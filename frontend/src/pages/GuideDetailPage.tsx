import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SafeGuideImage } from '@/components/ui/SafeGuideImage';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SignInPromptSheet } from '@/components/ui/SignInPromptSheet';
import { useStrings } from '@/content/useStrings';
import { idSchema } from '@/domain/public';
import { getVerifiedDate, isOfficiallyConfirmed } from '@/domain/verification';
import { useGuide } from '@/hooks/useGuide';
import { useRememberGuide } from '@/hooks/useRecentGuides';
import { useRelatedGuides } from '@/hooks/useRelatedGuides';
import { useRemoveSavedGuide, useSaveGuide, useSavedMembership } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

export default function GuideDetailPage() {
  const t = useStrings();
  const theme = useTheme();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const valid = idSchema.safeParse(id);
  const result = useGuide(valid.success ? valid.data : '');
  const rememberGuide = useRememberGuide();
  const save = useSaveGuide();
  const removeSaved = useRemoveSavedGuide();
  const resetSave = save.reset;
  const resetRemoveSaved = removeSaved.reset;

  const [collapsedSteps, setCollapsedSteps] = useState<Map<string, boolean>>(() => new Map());
  const [openFaqs, setOpenFaqs] = useState<Map<string, boolean>>(() => new Map());
  const [signInPromptOpen, setSignInPromptOpen] = useState(false);

  useEffect(() => {
    resetSave();
    resetRemoveSaved();
  }, [id, resetSave, resetRemoveSaved]);

  const errorCode = (result.error as { code?: string } | null)?.code?.split('/').at(-1);
  const unavailable = !valid.success || errorCode === 'not-found' || errorCode === 'permission-denied';
  const guide = unavailable ? undefined : result.data?.data;

  useEffect(() => {
    if (!guide) return;
    rememberGuide({
      catalogId: guide.catalogId,
      categoryId: guide.catalog.categoryId,
      locale: guide.locale,
      title: guide.title,
      agencyName: guide.catalog.agencyName,
    });
  }, [guide, rememberGuide]);

  const membership = useSavedMembership(guide?.catalogId);
  const related = useRelatedGuides(guide?.relatedCatalogIds ?? []);
  const isAlreadySaved = membership.status === 'saved';

  const isConfirmed = isOfficiallyConfirmed(guide?.confidence);
  const verifiedDate = guide ? getVerifiedDate(guide.confidence, guide.lastVerified) : undefined;
  const confidenceLabel = isConfirmed
    ? t.ui.highConfidence
    : guide?.confidence === 'secondary_source'
      ? t.ui.needsReview
      : t.ui.unverifiedConfidence;

  const groupedBlocks = useMemo(() => {
    const blocks = guide?.blocks ?? [];
    return {
      callouts: blocks.filter((b) => b.kind === 'callout'),
      documents: blocks.filter((b) => b.kind === 'document'),
      steps: blocks.filter((b) => b.kind === 'step'),
      fees: blocks.filter((b) => b.kind === 'fee'),
      contacts: blocks.filter((b) => b.kind === 'contact'),
      media: blocks.filter((b) => b.kind === 'media'),
      faqs: blocks.filter((b) => b.kind === 'faq'),
    };
  }, [guide?.blocks]);

  const shareText = guide
    ? [guide.title, guide.catalog.sourceUrl || window.location.href].filter(Boolean).join('\n')
    : '';

  const handleOpenExternalUrl = useCallback(
    (url: string) => {
      void safeOpenUrl(url).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(t.data.linkUnavailable);
      });
    },
    [t.data.linkUnavailable],
  );

  const handleCallNumber = useCallback(
    (phone: string) => {
      void callNumber(phone).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(t.data.linkUnavailable);
      });
    },
    [t.data.linkUnavailable],
  );

  const handleSavePress = () => {
    if (!guide) return;
    if (!user) {
      setSignInPromptOpen(true);
      return;
    }
    if (isAlreadySaved) removeSaved.mutate(guide.catalogId);
    else save.mutate(guide.catalog);
  };

  const handleSharePress = () => {
    if (!shareText) return;
    haptics.selection();
    if (typeof navigator !== 'undefined' && navigator.share) {
      void navigator.share({ title: guide?.title, text: shareText, url: window.location.href }).catch(() => undefined);
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(shareText).catch(() => undefined);
    }
  };

  const toggleStep = (stepKey: string) => {
    haptics.selection();
    setCollapsedSteps((prev) => {
      const next = new Map(prev);
      next.set(stepKey, !next.get(stepKey));
      return next;
    });
  };

  const toggleFaq = (faqKey: string) => {
    haptics.selection();
    setOpenFaqs((prev) => {
      const next = new Map(prev);
      next.set(faqKey, !next.get(faqKey));
      return next;
    });
  };

  if (unavailable || (!guide && !result.isPending)) {
    return (
      <div className="flex min-h-screen flex-col" style={{ backgroundColor: theme.colors.bgCanvas }}>
        <AppHeader
          title={t.home.allGuides}
          onBackPress={() => {
            if (window.history.length > 1) navigate(-1);
            else navigate('/', { replace: true });
          }}
        />
        <main className="mx-auto w-full max-w-5xl p-4">
          <DataState
            error={unavailable ? undefined : result.error}
            onRetry={result.refresh}
            message={unavailable ? t.data.notFound : undefined}
            offline={result.data?.offline}
            empty={valid.success && !result.error}
          />
        </main>
      </div>
    );
  }

  return (
    <Screen
      title={guide?.catalog.agencyName ?? t.home.allGuides}
      rightSlot={
        guide ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSharePress}
              aria-label={t.guide.share}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-80"
              style={{ backgroundColor: theme.colors.bgField }}
            >
              <Icon name="Share" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
            </button>
            <Button
              label={isAlreadySaved ? t.data.saved : t.data.save}
              variant={isAlreadySaved ? 'secondary' : 'primary'}
              pill
              size="sm"
              iconName={isAlreadySaved ? 'Check' : 'Bookmark'}
              disabled={save.isPending || removeSaved.isPending || (!!user && membership.status === 'unknown')}
              onPress={handleSavePress}
            />
          </div>
        ) : undefined
      }
    >
      <DataState
        loading={valid.success && result.isPending}
        error={result.error}
        onRetry={result.refresh}
        offline={result.data?.offline}
      />

      {guide ? (
        <>
          <DataState
            loading={save.isPending || removeSaved.isPending}
            error={save.error ?? removeSaved.error ?? membership.error}
            onRetry={
              save.error
                ? () => save.mutate(guide.catalog)
                : removeSaved.error
                  ? () => removeSaved.mutate(guide.catalogId)
                  : membership.refresh
            }
          />

          {/* Hero Card */}
          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge type={guide.catalog.kind} />
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: isConfirmed
                    ? theme.colors.brandBlueTint9
                    : theme.colors.semanticDangerBg,
                  color: isConfirmed ? theme.colors.textLink : theme.colors.semanticDanger,
                }}
              >
                <Icon
                  name={isConfirmed ? 'Shield' : 'Alert'}
                  size={theme.sizes.iconXs}
                  color={isConfirmed ? theme.colors.actionPrimary : theme.colors.semanticDanger}
                />
                <span>{confidenceLabel}</span>
              </span>
            </div>

            <h1
              className="text-[22px] font-semibold leading-8"
              style={{ color: theme.colors.textPrimary }}
            >
              {guide.title}
            </h1>

            {guide.catalog.agencyName ? (
              <div className="flex items-center gap-1.5">
                <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                <span className="text-[13px] font-semibold" style={{ color: theme.colors.textLink }}>
                  {guide.catalog.agencyName}
                </span>
              </div>
            ) : null}

            {guide.summary ? (
              <p className="text-[15px] leading-6" style={{ color: theme.colors.textSecondary }}>
                {guide.summary}
              </p>
            ) : null}

            {guide.processingTime || verifiedDate ? (
              <div
                className="flex flex-col gap-3 rounded-[14px] border p-3 sm:flex-row sm:items-stretch"
                style={{
                  backgroundColor: theme.colors.bgInset,
                  borderColor: theme.colors.borderSubtle,
                }}
              >
                {guide.processingTime ? (
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <span className="text-xs" style={{ color: theme.colors.textMuted }}>
                        {t.guide.processing}
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold" style={{ color: theme.colors.textPrimary }}>
                      {guide.processingTime}
                    </p>
                  </div>
                ) : null}

                {guide.processingTime && verifiedDate ? (
                  <div
                    className="h-px sm:h-auto sm:w-px"
                    style={{ backgroundColor: theme.colors.borderSubtle }}
                  />
                ) : null}

                {verifiedDate ? (
                  <div className="flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Icon name="Check" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <span className="text-xs" style={{ color: theme.colors.textMuted }}>
                        {t.guide.verified}
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold" style={{ color: theme.colors.textPrimary }}>
                      {verifiedDate}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {guide.catalog.sourceUrl ? (
              <Button
                label={t.ui.acceptAction}
                iconName="ExternalLink"
                pill
                onPress={() => handleOpenExternalUrl(guide.catalog.sourceUrl)}
              />
            ) : null}
          </Card>

          <p className="px-1 text-xs" style={{ color: theme.colors.textMuted }}>
            {t.guide.infoNotice}
          </p>

          {!isConfirmed ? (
            <div
              className="flex items-start gap-2.5 rounded-[14px] border p-3"
              style={{
                backgroundColor: theme.colors.brandBlueTint6,
                borderColor: theme.colors.borderAccent,
              }}
            >
              <Icon name="Info" size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
              <p className="flex-1 text-[13px]" style={{ color: theme.colors.textPrimary }}>
                {t.guide.unverified}
              </p>
            </div>
          ) : null}

          {/* Callouts */}
          {groupedBlocks.callouts.map((block) => (
            <Card key={block.id} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <Icon
                  name={block.warnings.length > 0 ? 'Alert' : 'Info'}
                  size={theme.sizes.iconMd}
                  color={
                    block.warnings.length > 0
                      ? theme.colors.semanticDanger
                      : theme.colors.actionPrimary
                  }
                />
                <h2 className="text-base font-semibold" style={{ color: theme.colors.textPrimary }}>
                  {block.title || t.guide.notesTitle}
                </h2>
              </div>
              {block.body ? <MarkdownText>{block.body}</MarkdownText> : null}
              {block.warnings.map((warning, wIdx) => (
                <div
                  key={wIdx}
                  className="rounded-xl border p-3 text-[13px]"
                  style={{
                    backgroundColor: theme.colors.semanticDangerBg,
                    borderColor: theme.colors.semanticDangerBorder,
                    color: theme.colors.semanticDanger,
                  }}
                >
                  {warning}
                </div>
              ))}
            </Card>
          ))}

          {/* Media */}
          {groupedBlocks.media.map((block) => {
            if (!block.imageUrl && !block.title && !block.alt) return null;
            return (
              <Card key={block.id} noPadding>
                {block.imageUrl ? (
                  <SafeGuideImage uri={block.imageUrl} alt={block.alt || block.title || undefined} />
                ) : null}
                {block.title || block.alt ? (
                  <div className="px-4 py-3">
                    <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                      {block.title || block.alt}
                    </p>
                  </div>
                ) : null}
              </Card>
            );
          })}

          {/* Eligibility & Outcome */}
          {guide.eligibility.length > 0 || !!guide.outcome ? (
            <Card className="flex flex-col gap-4">
              {guide.eligibility.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  <h2 className="text-base font-semibold" style={{ color: theme.colors.textPrimary }}>
                    {t.guide.eligibility}
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {guide.eligibility.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: theme.colors.brand100 }}
                        >
                          <Icon name="Check" size={12} color={theme.colors.actionPrimary} />
                        </span>
                        <span className="flex-1 text-[15px] leading-6" style={{ color: theme.colors.textPrimary }}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {guide.eligibility.length > 0 && guide.outcome ? (
                <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
              ) : null}

              {guide.outcome ? (
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.colors.textMuted }}>
                    {t.guide.outcome}
                  </p>
                  <MarkdownText>{guide.outcome}</MarkdownText>
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* Required Documents */}
          {groupedBlocks.documents.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.documentsTitle} />
              <Card noPadding>
                {groupedBlocks.documents.map((doc, idx) => (
                  <div key={doc.id} className="flex flex-col gap-2 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: theme.colors.brand100 }}
                      >
                        <Icon name="FileText" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                      </div>
                      <h3 className="flex-1 text-[15px] font-semibold" style={{ color: theme.colors.textPrimary }}>
                        {doc.title}
                      </h3>
                    </div>
                    {doc.body ? <MarkdownText>{doc.body}</MarkdownText> : null}
                    {doc.url ? (
                      <Button
                        label={t.ui.acceptAction}
                        variant="link"
                        iconName="ExternalLink"
                        onPress={() => handleOpenExternalUrl(doc.url)}
                      />
                    ) : null}
                    {idx < groupedBlocks.documents.length - 1 ? (
                      <div className="mt-2 h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
                    ) : null}
                  </div>
                ))}
              </Card>
            </section>
          ) : null}

          {/* Steps */}
          {groupedBlocks.steps.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.stepsTitle} />
              <div className="flex flex-col gap-3">
                {groupedBlocks.steps.map((step, idx) => {
                  const stepKey = `${guide.catalogId}:${step.id}`;
                  const expanded = !collapsedSteps.get(stepKey);
                  return (
                    <Card key={step.id} className="flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStep(stepKey)}
                        aria-expanded={expanded}
                        className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 text-left"
                      >
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: theme.colors.actionPrimary,
                            color: theme.colors.textOnPrimary,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className="flex-1 text-[15px] font-semibold"
                          style={{ color: theme.colors.textPrimary }}
                        >
                          {step.title || `${idx + 1}`}
                        </span>
                        <Icon
                          name={expanded ? 'ChevronDown' : 'ChevronRight'}
                          size={theme.sizes.iconMd}
                          color={theme.colors.textMuted}
                        />
                      </button>

                      {expanded ? (
                        <div className="flex flex-col gap-2.5 pl-10">
                          {step.body ? <MarkdownText>{step.body}</MarkdownText> : null}

                          {step.warnings.map((warning, wIdx) => (
                            <div
                              key={wIdx}
                              className="flex items-start gap-2 rounded-xl border p-3 text-[13px]"
                              style={{
                                backgroundColor: theme.colors.semanticDangerBg,
                                borderColor: theme.colors.semanticDangerBorder,
                                color: theme.colors.semanticDanger,
                              }}
                            >
                              <Icon name="Alert" size={theme.sizes.iconSm} color={theme.colors.semanticDanger} />
                              <span className="flex-1">{warning}</span>
                            </div>
                          ))}

                          {step.imageUrl ? (
                            <SafeGuideImage uri={step.imageUrl} alt={step.alt || undefined} />
                          ) : null}

                          <div className="flex flex-wrap gap-2">
                            {step.url ? (
                              <Button
                                label={t.ui.acceptAction}
                                variant="primary"
                                pill
                                size="sm"
                                iconName="ExternalLink"
                                onPress={() => handleOpenExternalUrl(step.url)}
                              />
                            ) : null}
                            {step.phone ? (
                              <Button
                                label={step.phone}
                                variant="secondary"
                                pill
                                size="sm"
                                iconName="Phone"
                                onPress={() => handleCallNumber(step.phone)}
                              />
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Official Fees */}
          {groupedBlocks.fees.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.feesTitle} />
              <Card noPadding>
                {groupedBlocks.fees.map((fee, idx) => (
                  <div key={fee.id} className="flex flex-col gap-1.5 px-5 py-4">
                    <h3 className="text-[15px] font-semibold" style={{ color: theme.colors.textPrimary }}>
                      {fee.title}
                    </h3>
                    {fee.body ? <MarkdownText>{fee.body}</MarkdownText> : null}
                    {idx < groupedBlocks.fees.length - 1 ? (
                      <div className="mt-2 h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
                    ) : null}
                  </div>
                ))}
              </Card>
            </section>
          ) : null}

          {/* Contact Information */}
          {groupedBlocks.contacts.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.contactsTitle} />
              <div className="flex flex-col gap-3">
                {groupedBlocks.contacts.map((contact) => (
                  <Card key={contact.id} className="flex flex-col gap-2">
                    <h3 className="text-[15px] font-semibold" style={{ color: theme.colors.textPrimary }}>
                      {contact.title}
                    </h3>
                    {contact.body ? <MarkdownText>{contact.body}</MarkdownText> : null}
                    <div className="flex flex-wrap gap-2">
                      {contact.phone ? (
                        <Button
                          label={contact.phone}
                          variant="secondary"
                          pill
                          size="sm"
                          iconName="Phone"
                          onPress={() => handleCallNumber(contact.phone)}
                        />
                      ) : null}
                      {contact.url ? (
                        <Button
                          label={t.ui.acceptAction}
                          variant="link"
                          iconName="ExternalLink"
                          onPress={() => handleOpenExternalUrl(contact.url)}
                        />
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* FAQs */}
          {groupedBlocks.faqs.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.faqTitle} />
              <Card noPadding>
                {groupedBlocks.faqs.map((faq, idx) => {
                  const faqKey = `${guide.catalogId}:${faq.id}`;
                  const open = Boolean(openFaqs.get(faqKey));
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        onClick={() => toggleFaq(faqKey)}
                        aria-expanded={open}
                        className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left transition-opacity hover:opacity-80"
                      >
                        <span className="flex-1 text-[15px] font-medium" style={{ color: theme.colors.textPrimary }}>
                          {faq.title}
                        </span>
                        <Icon
                          name={open ? 'ChevronDown' : 'ChevronRight'}
                          size={theme.sizes.iconSm}
                          color={theme.colors.textMuted}
                        />
                      </button>
                      {open && faq.body ? (
                        <div className="px-5 pb-4">
                          <MarkdownText>{faq.body}</MarkdownText>
                        </div>
                      ) : null}
                      {idx < groupedBlocks.faqs.length - 1 ? (
                        <div className="mx-5 h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
                      ) : null}
                    </div>
                  );
                })}
              </Card>
            </section>
          ) : null}

          {/* Sources */}
          {guide.sources.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.sources} />
              <Card noPadding>
                {guide.sources.map((src, idx) => (
                  <ListRow
                    key={`${src.url}-${idx}`}
                    iconName="ExternalLink"
                    title={src.title}
                    onPress={() => handleOpenExternalUrl(src.url)}
                    showDivider={idx < guide.sources.length - 1}
                  />
                ))}
              </Card>
            </section>
          ) : null}

          {/* Related Guides */}
          {guide.relatedCatalogIds.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionHeader title={t.guide.related} />
              <Card noPadding>
                {guide.relatedCatalogIds.map((relatedId, idx) => {
                  const relatedEntry = related.entriesById.get(relatedId);
                  return (
                    <ListRow
                      key={relatedId}
                      iconName="FileText"
                      title={relatedEntry?.title || t.guide.relatedFallback}
                      subtitle={relatedEntry?.agencyName || undefined}
                      onPress={() => navigate(`/guide/${encodeURIComponent(relatedId)}`)}
                      showDivider={idx < guide.relatedCatalogIds.length - 1}
                    />
                  );
                })}
              </Card>
            </section>
          ) : null}

          <div className="flex items-center justify-center gap-4 pt-2">
            <Button
              label={t.guide.reportIssue}
              variant="link"
              iconName="Flag"
              onPress={() => navigate(`/feedback?serviceId=${encodeURIComponent(guide.serviceId)}`)}
            />
            <Button
              label={t.data.refresh}
              variant="link"
              iconName="RotateCw"
              onPress={() => void result.refresh().catch(() => undefined)}
            />
          </div>
        </>
      ) : null}

      <SignInPromptSheet
        visible={signInPromptOpen}
        message={t.auth.guestPromptSaved}
        onClose={() => setSignInPromptOpen(false)}
      />
    </Screen>
  );
}
