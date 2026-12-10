import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SafeGuideImage } from '@/components/ui/SafeGuideImage';
import { Screen, usePageStyles } from '@/components/ui/Screen';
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
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

/**
 * Apple iOS + Uber Eats inspired Citizen Guide Detail screen.
 * Shares a 1:1 visual hierarchy with admin-dashboard's CitizenGuideView preview:
 * - Crisp white hero card with type/verified pills, large title, agency & summary
 * - 2-column hairline metadata strip (Processing time + Last verified)
 * - Primary "Open official site" + Save + Share actions
 * - Apple inset-grouped cards for Eligibility & Outcome, Required Documents,
 *   collapsible numbered Steps, Official Fees, Contacts, FAQs, Sources & Related Guides.
 */
export default function GuideScreen() {
  const t = useStrings();
  const s = usePageStyles();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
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
    ? [guide.title, guide.catalog.sourceUrl].filter(Boolean).join('\n')
    : '';

  const handleOpenExternalUrl = useCallback(
    (url: string) => {
      void safeOpenUrl(url).then((opened) => {
        if (!opened) Alert.alert(t.data.linkUnavailable);
      });
    },
    [t.data.linkUnavailable],
  );

  const handleCallNumber = useCallback(
    (phone: string) => {
      void callNumber(phone).then((opened) => {
        if (!opened) Alert.alert(t.data.linkUnavailable);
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
    if (isAlreadySaved) {
      removeSaved.mutate(guide.catalogId);
    } else {
      save.mutate(guide.catalog);
    }
  };

  const handleSharePress = () => {
    if (!shareText) return;
    haptics.selection();
    void Share.share({ message: shareText }).catch(() => undefined);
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
      <View style={s.screen}>
        <AppHeader title={t.home.allGuides} onBackPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)');
        }} />
        <View style={s.body}>
          <DataState
            error={unavailable ? undefined : result.error}
            onRetry={result.refresh}
            message={unavailable ? t.data.notFound : undefined}
            offline={result.data?.offline}
            empty={valid.success && !result.error}
          />
        </View>
      </View>
    );
  }

  return (
    <Screen
      title={guide?.catalog.agencyName ?? t.home.allGuides}
      rightSlot={
        guide ? (
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleSharePress}
              accessibilityRole="button"
              accessibilityLabel={t.guide.share}
              style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressed]}
            >
              <Icon name="Share" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
            </Pressable>
            <Button
              label={isAlreadySaved ? t.data.saved : t.data.save}
              variant={isAlreadySaved ? 'secondary' : 'primary'}
              pill
              size="sm"
              iconName={isAlreadySaved ? 'Check' : 'Bookmark'}
              disabled={save.isPending || removeSaved.isPending || (!!user && membership.status === 'unknown')}
              onPress={handleSavePress}
            />
          </View>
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

          {/* Citizen Hero Card */}
          <Card style={styles.heroCard}>
            <View style={styles.heroBadgeRow}>
              <Badge type={guide.catalog.kind} />
              <View style={[styles.statusPill, isConfirmed ? styles.confirmedPill : styles.reviewPill]}>
                <Icon
                  name={isConfirmed ? 'Shield' : 'Alert'}
                  size={theme.sizes.iconXs}
                  color={isConfirmed ? theme.colors.actionPrimary : theme.colors.semanticDanger}
                />
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[styles.statusText, isConfirmed ? styles.confirmedText : styles.reviewText]}
                >
                  {confidenceLabel}
                </Text>
              </View>
            </View>

            <Text accessibilityRole="header" style={styles.heroTitle}>
              {guide.title}
            </Text>

            {guide.catalog.agencyName ? (
              <View style={styles.agencyRow}>
                <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                <Text style={styles.agencyLabel}>{guide.catalog.agencyName}</Text>
              </View>
            ) : null}

            {guide.summary ? <Text style={styles.summaryText}>{guide.summary}</Text> : null}

            {/* Metadata Strip */}
            {(guide.processingTime || verifiedDate) ? (
              <View style={styles.metaStrip}>
                {guide.processingTime ? (
                  <View style={styles.metaCell}>
                    <View style={styles.metaLabelRow}>
                      <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <Text maxFontSizeMultiplier={1.2} style={styles.metaLabel}>
                        {t.guide.processing}
                      </Text>
                    </View>
                    <Text style={styles.metaValue}>{guide.processingTime}</Text>
                  </View>
                ) : null}

                {guide.processingTime && verifiedDate ? (
                  <View style={styles.metaDivider} />
                ) : null}

                {verifiedDate ? (
                  <View style={styles.metaCell}>
                    <View style={styles.metaLabelRow}>
                      <Icon name="Check" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <Text maxFontSizeMultiplier={1.2} style={styles.metaLabel}>
                        {t.guide.verified}
                      </Text>
                    </View>
                    <Text style={styles.metaValue}>{verifiedDate}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {guide.catalog.sourceUrl ? (
              <Button
                label={t.ui.acceptAction}
                iconName="ExternalLink"
                pill
                onPress={() => {
                  handleOpenExternalUrl(guide.catalog.sourceUrl);
                }}
              />
            ) : null}
          </Card>

          <Text style={styles.infoNotice}>{t.guide.infoNotice}</Text>

          {!isConfirmed ? (
            <View style={styles.noticeBanner}>
              <Icon name="Info" size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
              <Text style={styles.noticeBannerText}>{t.guide.unverified}</Text>
            </View>
          ) : null}

          {/* Callouts & Warnings */}
          {groupedBlocks.callouts.map((block) => (
            <Card key={block.id} style={styles.calloutCard}>
              <View style={styles.calloutHeader}>
                <Icon
                  name={block.warnings.length > 0 ? 'Alert' : 'Info'}
                  size={theme.sizes.iconMd}
                  color={
                    block.warnings.length > 0
                      ? theme.colors.semanticDanger
                      : theme.colors.actionPrimary
                  }
                />
                <Text style={styles.cardHeading}>{block.title || t.guide.notesTitle}</Text>
              </View>
              {block.body ? <MarkdownText>{block.body}</MarkdownText> : null}
              {block.warnings.map((warning, wIdx) => (
                <View key={wIdx} style={styles.warningBox}>
                  <Text style={styles.warningText}>{warning}</Text>
                </View>
              ))}
            </Card>
          ))}

          {/* Media Blocks */}
          {groupedBlocks.media.map((block) => {
            if (!block.imageUrl && !block.title && !block.alt) return null;
            return (
              <Card key={block.id} style={styles.mediaCard} noPadding>
                {block.imageUrl ? (
                  <SafeGuideImage
                    uri={block.imageUrl}
                    alt={block.alt || block.title || undefined}
                    style={s.image}
                  />
                ) : null}
                {(block.title || block.alt) ? (
                  <View style={styles.mediaCaptionBox}>
                    <Text style={styles.mediaCaption}>{block.title || block.alt}</Text>
                  </View>
                ) : null}
              </Card>
            );
          })}

          {/* Eligibility & Expected Outcome (Apple Grouped Card) */}
          {(guide.eligibility.length > 0 || !!guide.outcome) ? (
            <Card style={styles.groupedSectionCard}>
              {guide.eligibility.length > 0 ? (
                <View style={styles.subsection}>
                  <Text style={styles.cardHeading}>{t.guide.eligibility}</Text>
                  <View style={styles.bulletList}>
                    {guide.eligibility.map((item, idx) => (
                      <View key={idx} style={styles.bulletRow}>
                        <View style={styles.bulletIconCircle}>
                          <Icon name="Check" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                        </View>
                        <Text style={styles.bulletText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {guide.eligibility.length > 0 && guide.outcome ? (
                <View style={styles.sectionHairline} />
              ) : null}

              {guide.outcome ? (
                <View style={styles.subsection}>
                  <Text style={styles.metaEyebrow}>{t.guide.outcome}</Text>
                  <MarkdownText>{guide.outcome}</MarkdownText>
                </View>
              ) : null}
            </Card>
          ) : null}

          {/* Required Documents */}
          {groupedBlocks.documents.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.documentsTitle} />
              <Card noPadding>
                {groupedBlocks.documents.map((doc, idx) => {
                  const isLast = idx === groupedBlocks.documents.length - 1;
                  return (
                    <View key={doc.id} style={styles.docRow}>
                      <View style={styles.docTitleRow}>
                        <View style={styles.docIconBox}>
                          <Icon name="FileText" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                        </View>
                        <Text style={styles.docTitle}>{doc.title}</Text>
                      </View>
                      {doc.body ? <MarkdownText>{doc.body}</MarkdownText> : null}
                      {doc.url ? (
                        <Button
                          label={t.ui.acceptAction}
                          variant="link"
                          iconName="ExternalLink"
                          onPress={() => {
                            handleOpenExternalUrl(doc.url);
                          }}
                        />
                      ) : null}
                      {!isLast ? <View style={styles.docDivider} /> : null}
                    </View>
                  );
                })}
              </Card>
            </View>
          ) : null}

          {/* Step-by-step Instructions */}
          {groupedBlocks.steps.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.stepsTitle} />
              <View style={styles.stepsStack}>
                {groupedBlocks.steps.map((step, idx) => {
                  const stepKey = `${guide.catalogId}:${step.id}`;
                  const expanded = !collapsedSteps.get(stepKey);
                  return (
                    <Card key={step.id} style={styles.stepCard}>
                      <Pressable
                        onPress={() => toggleStep(stepKey)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                        accessibilityLabel={step.title || `${idx + 1}`}
                        style={styles.stepHeaderRow}
                      >
                        <View style={styles.stepCircle}>
                          <Text maxFontSizeMultiplier={1.2} style={styles.stepCircleText}>
                            {idx + 1}
                          </Text>
                        </View>
                        <Text style={styles.stepTitle}>
                          {step.title || `${idx + 1}`}
                        </Text>
                        <Icon
                          name={expanded ? 'ChevronDown' : 'ChevronRight'}
                          size={theme.sizes.iconMd}
                          color={theme.colors.textMuted}
                        />
                      </Pressable>

                      {expanded ? (
                        <View style={styles.stepBody}>
                          {step.body ? <MarkdownText>{step.body}</MarkdownText> : null}

                          {step.warnings.map((warning, wIdx) => (
                            <View key={wIdx} style={styles.warningBox}>
                              <Icon name="Alert" size={theme.sizes.iconSm} color={theme.colors.semanticDanger} />
                              <Text style={styles.warningText}>{warning}</Text>
                            </View>
                          ))}

                          {step.imageUrl ? (
                            <SafeGuideImage
                              uri={step.imageUrl}
                              alt={step.alt || undefined}
                              style={s.image}
                            />
                          ) : null}

                          {step.url ? (
                            <Button
                              label={t.ui.acceptAction}
                              variant="primary"
                              pill
                              size="sm"
                              iconName="ExternalLink"
                              onPress={() => {
                                handleOpenExternalUrl(step.url);
                              }}
                            />
                          ) : null}

                          {step.phone ? (
                            <Button
                              label={step.phone}
                              variant="secondary"
                              pill
                              size="sm"
                              iconName="Phone"
                              onPress={() => {
                                handleCallNumber(step.phone);
                              }}
                            />
                          ) : null}
                        </View>
                      ) : null}
                    </Card>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Official Fees */}
          {groupedBlocks.fees.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.feesTitle} />
              <Card noPadding>
                {groupedBlocks.fees.map((fee, idx) => {
                  const isLast = idx === groupedBlocks.fees.length - 1;
                  return (
                    <View key={fee.id} style={styles.feeRow}>
                      <Text style={styles.docTitle}>{fee.title}</Text>
                      {fee.body ? <MarkdownText>{fee.body}</MarkdownText> : null}
                      {!isLast ? <View style={styles.docDivider} /> : null}
                    </View>
                  );
                })}
              </Card>
            </View>
          ) : null}

          {/* Contact Information */}
          {groupedBlocks.contacts.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.contactsTitle} />
              <View style={styles.stepsStack}>
                {groupedBlocks.contacts.map((contact) => (
                  <Card key={contact.id} style={styles.contactCard}>
                    <Text style={styles.docTitle}>{contact.title}</Text>
                    {contact.body ? <MarkdownText>{contact.body}</MarkdownText> : null}
                    {contact.phone ? (
                      <Button
                        label={contact.phone}
                        variant="secondary"
                        pill
                        size="sm"
                        iconName="Phone"
                        onPress={() => {
                          handleCallNumber(contact.phone);
                        }}
                      />
                    ) : null}
                    {contact.url ? (
                      <Button
                        label={t.ui.acceptAction}
                        variant="link"
                        iconName="ExternalLink"
                        onPress={() => {
                          handleOpenExternalUrl(contact.url);
                        }}
                      />
                    ) : null}
                  </Card>
                ))}
              </View>
            </View>
          ) : null}

          {/* FAQs */}
          {groupedBlocks.faqs.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.faqTitle} />
              <Card noPadding>
                {groupedBlocks.faqs.map((faq, idx) => {
                  const faqKey = `${guide.catalogId}:${faq.id}`;
                  const open = Boolean(openFaqs.get(faqKey));
                  const isLast = idx === groupedBlocks.faqs.length - 1;
                  return (
                    <View key={faq.id}>
                      <Pressable
                        onPress={() => toggleFaq(faqKey)}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: open }}
                        accessibilityLabel={faq.title}
                        style={({ pressed }) => [styles.faqRow, pressed && styles.pressed]}
                      >
                        <Text style={styles.faqQuestion}>{faq.title}</Text>
                        <Icon
                          name={open ? 'ChevronDown' : 'ChevronRight'}
                          size={theme.sizes.iconSm}
                          color={theme.colors.textMuted}
                        />
                      </Pressable>
                      {open && faq.body ? (
                        <View style={styles.faqAnswer}>
                          <MarkdownText>{faq.body}</MarkdownText>
                        </View>
                      ) : null}
                      {!isLast ? <View style={styles.faqDivider} /> : null}
                    </View>
                  );
                })}
              </Card>
            </View>
          ) : null}

          {/* Official Sources */}
          {guide.sources.length > 0 ? (
            <View style={styles.sectionBlock}>
              <SectionHeader title={t.guide.sources} />
              <Card noPadding>
                {guide.sources.map((src, idx) => (
                  <ListRow
                    key={`${src.url}-${idx}`}
                    iconName="ExternalLink"
                    title={src.title}
                    onPress={() => {
                      handleOpenExternalUrl(src.url);
                    }}
                    showDivider={idx < guide.sources.length - 1}
                  />
                ))}
              </Card>
            </View>
          ) : null}

          {/* Related Guides */}
          {guide.relatedCatalogIds.length > 0 ? (
            <View style={styles.sectionBlock}>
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
                      onPress={() =>
                        router.push({ pathname: '/guide/[id]', params: { id: relatedId } })
                      }
                      showDivider={idx < guide.relatedCatalogIds.length - 1}
                    />
                  );
                })}
              </Card>
            </View>
          ) : null}

          <View style={styles.footerActions}>
            <Button
              label={t.guide.reportIssue}
              variant="link"
              iconName="Flag"
              onPress={() =>
                router.push({ pathname: '/feedback', params: { serviceId: guide.serviceId } })
              }
            />
            <Button
              label={t.data.refresh}
              variant="link"
              iconName="RotateCw"
              onPress={() => {
                void result.refresh().catch(() => undefined);
              }}
            />
          </View>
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

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    headerIconBtn: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroCard: {
      gap: theme.spacing.md,
      padding: theme.spacing.xl,
    },
    heroBadgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    confirmedPill: {
      backgroundColor: theme.colors.brandBlueTint9,
    },
    reviewPill: {
      backgroundColor: theme.colors.semanticDangerBg,
    },
    statusText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    confirmedText: {
      color: theme.colors.textLink,
    },
    reviewText: {
      color: theme.colors.semanticDanger,
    },
    heroTitle: {
      ...theme.typography.appTitle,
      fontFamily: theme.fontFamilies.headingBold,
      color: theme.colors.textPrimary,
    },
    agencyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    agencyLabel: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
      flex: 1,
    },
    summaryText: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
    },
    metaStrip: {
      flexDirection: 'row',
      alignItems: 'stretch',
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.bgInset,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      gap: theme.spacing.md,
    },
    metaCell: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    metaDivider: {
      width: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
    },
    metaLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    metaLabel: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    metaValue: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    infoNotice: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      paddingHorizontal: theme.spacing.xs,
    },
    noticeBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.brandBlueTint6,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderAccent,
      padding: theme.spacing.md,
    },
    noticeBannerText: {
      ...theme.typography.footer,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    calloutCard: {
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.brandBlueTint6,
      borderColor: theme.colors.borderAccent,
    },
    calloutHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    cardHeading: {
      ...theme.typography.sectionTitle,
      color: theme.colors.textPrimary,
    },
    mediaCard: {
      overflow: 'hidden',
    },
    mediaCaptionBox: {
      padding: theme.spacing.md,
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
    },
    mediaCaption: {
      ...theme.typography.footer,
      color: theme.colors.textSecondary,
    },
    groupedSectionCard: {
      gap: theme.spacing.md,
    },
    subsection: {
      gap: theme.spacing.sm,
    },
    sectionHairline: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
    },
    bulletList: {
      gap: theme.spacing.sm,
    },
    bulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    bulletIconCircle: {
      width: theme.sizes.iconLg,
      height: theme.sizes.iconLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brandBlueTint9,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: theme.spacing.xxs,
    },
    bulletText: {
      ...theme.typography.body,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    metaEyebrow: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textMuted,
      textTransform: 'uppercase',
    },
    sectionBlock: {
      gap: theme.spacing.xs,
    },
    docRow: {
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    docTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    docIconBox: {
      width: theme.sizes.iconBox,
      height: theme.sizes.iconBox,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.brandBlueTint9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    docTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    docDivider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginTop: theme.spacing.sm,
    },
    feeRow: {
      padding: theme.spacing.lg,
      gap: theme.spacing.xs,
    },
    stepsStack: {
      gap: theme.spacing.md,
    },
    stepCard: {
      gap: theme.spacing.md,
    },
    stepHeaderRow: {
      minHeight: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    stepCircle: {
      width: theme.sizes.stepCircle,
      height: theme.sizes.stepCircle,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepCircleText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingBold,
      color: theme.colors.textOnPrimary,
      fontVariant: ['tabular-nums'],
    },
    stepTitle: {
      flex: 1,
      ...theme.typography.sectionTitle,
      color: theme.colors.textPrimary,
    },
    stepBody: {
      paddingLeft: theme.sizes.stepCircle + theme.spacing.md,
      gap: theme.spacing.sm,
    },
    warningBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.xs,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.semanticDangerBg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.semanticDangerBorder,
      padding: theme.spacing.sm,
    },
    warningText: {
      ...theme.typography.footer,
      color: theme.colors.semanticDanger,
      flex: 1,
    },
    contactCard: {
      gap: theme.spacing.sm,
    },
    faqRow: {
      minHeight: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    faqQuestion: {
      flex: 1,
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    faqAnswer: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.md,
    },
    faqDivider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg,
    },
    footerActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: theme.spacing.sm,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
