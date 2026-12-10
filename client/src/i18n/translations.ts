import type { LocaleCode } from '@shared/index';

export type UiLang = 'en' | 'si' | 'ta';

export function localeCodeToUiLang(locale: LocaleCode): UiLang {
  switch (locale) {
    case 'si-LK':
      return 'si';
    case 'ta-LK':
      return 'ta';
    default:
      return 'en';
  }
}

const en = {
  'app.name': 'Taprofind',
  'app.quickSearch': 'Quick search',
  'app.roleLabel': 'Role',
  'app.skipToContent': 'Skip to main content',
  'app.openMenu': 'Open navigation menu',
  'app.closeMenu': 'Close navigation menu',
  'app.primaryNav': 'Primary navigation',
  'app.offlineBanner': "You're offline. Reconnect to save changes.",
  'nav.dashboard': 'Dashboard',
  'app.pageNotFound': 'Page not found',
  'nav.guides': 'Guides',
  'nav.contacts': 'Contacts',
  'nav.agencies': 'Departments',
  'nav.documents': 'Documents',
  'nav.sources': 'Sources',
  'nav.media': 'Media',
  'nav.reviewQueue': 'Reviews',
  'nav.reports': 'Reports',
  'nav.settings': 'Settings',
  'actions.create': 'Create',
  'actions.edit': 'Edit',
  'actions.saveDraft': 'Save draft',
  'actions.delete': 'Delete',
  'actions.remove': 'Remove',
  'actions.archive': 'Archive',
  'actions.restore': 'Restore',
  'actions.search': 'Search',
  'actions.retry': 'Try again',
  'search.failed': 'Search is temporarily unavailable.',
  'actions.filter': 'Filter',
  'actions.clearFilters': 'Clear filters',
  'actions.cancel': 'Cancel',
  'actions.close': 'Close',
  'actions.publishGuide': 'Publish',
  'actions.republish': 'Republish',
  'actions.addImageLink': 'Add image link',
  'fields.imageUrl': 'Image URL',
  'confirm.linkedRecord': 'Remove this item from its guides before deleting.',
  'actions.uploadImage': 'Upload image',
  'actions.copy': 'Copy',
  'actions.copied': 'Copied',
  'actions.refresh': 'Refresh',
  'actions.undo': 'Undo',
  'actions.stay': 'Stay',
  'actions.leave': 'Leave',
  'actions.apply': 'Apply',
  'actions.createGuide': 'Create guide',
  'actions.browseGuides': 'Browse guides',
  'actions.openEditor': 'Edit',
  'actions.addContact': 'Add contact',
  'actions.addAgency': 'Add department',
  'actions.addDocument': 'Add document',
  'actions.addSource': 'Add source',
  'actions.saveGuide': 'Save guide',
  'actions.saveContact': 'Save contact',
  'actions.saveAgency': 'Save department',
  'actions.saveDocument': 'Save document',
  'actions.saveSource': 'Save source',
  'actions.saveChanges': 'Save changes',
  'actions.createAndAttach': 'Create and attach',
  'actions.verifyToday': 'Verify today',
  'actions.submitGuide': 'Submit',
  'actions.addStepDetail': 'Add detail',
  'actions.removeStepDetail': 'Remove {detail}',
  'actions.requestChanges': 'Return',
  'actions.approveGuide': 'Approve',
  'actions.addBlock': 'Add block',
  'actions.addWarning': 'Add warning',
  'actions.reloadDisk': 'Reload',
  'actions.overwriteDisk': 'Overwrite',
  'actions.dismiss': 'Dismiss',
  'actions.viewAll': 'All',
  'status.draft': 'Draft',
  'status.in_review': 'In review',
  'status.approved': 'Approved',
  'status.published': 'Published',
  'status.archived': 'Archived',
  'status.deprecated': 'Deprecated',
  'status.active': 'Active',
  'status.missing': 'Missing',
  'states.loadingGuides': 'Loading guides',
  'states.loadingDocuments': 'Loading documents',
  'states.loadingContacts': 'Loading contacts',
  'states.loadingAgencies': 'Loading departments',
  'states.loadingSources': 'Loading sources',
  'states.loadingMedia': 'Loading media',
  'states.loadingReports': 'Loading reports',
  'states.loadingQueue': 'Loading review queue',
  'states.loadingGuide': 'Loading guide',
  'states.loadingSnapshot': 'Loading snapshot',
  'states.searching': 'Searching',
  'states.saving': 'Saving',
  'states.uploading': 'Uploading',
  'states.creating': 'Creating',
  'states.restoring': 'Restoring',
  'states.savedJustNow': 'Saved',
  'states.savedAgoSec': 'Saved {count}s ago',
  'states.savedAgoMin': 'Saved {count}m ago',
  'states.unsavedAuto': 'Saving changes',
  'states.unsavedPublished': 'Unsaved edits',
  'states.upToDate': 'Saved',
  'states.noResults': 'No results',
  'states.noResultsFor': "No results for '{query}'",
  'fields.title': 'Title',
  'fields.summary': 'Summary',
  'fields.category': 'Category',
  'fields.type': 'Type',
  'fields.language': 'Language',
  'fields.owner': 'Owner',
  'fields.lastUpdated': 'Last updated',
  'fields.lastVerified': 'Last verified',
  'fields.slug': 'Slug',
  'fields.source': 'Source',
  'fields.link': 'Link',
  'fields.phone': 'Phone',
  'fields.email': 'Email',
  'fields.openingHours': 'Opening hours',
  'fields.fee': 'Fee',
  'fields.duration': 'Duration',
  'fields.durationMin': 'Minimum',
  'fields.durationMax': 'Maximum (optional)',
  'fields.durationUnit': 'Unit',
  'fields.savedDuration': 'Saved duration: {duration}',
  'durationUnit.minutes': 'Minutes',
  'durationUnit.hours': 'Hours',
  'durationUnit.days': 'Days',
  'fields.serviceName': 'Service',
  'fields.variant': 'Variant',
  'fields.agency': 'Department',
  'fields.agencies': 'Departments',
  'fields.officialLink': 'Official link',
  'fields.officialSources': 'Sources',
  'fields.whereToGo': 'Where to go',
  'fields.howToGetGuide': 'Related guide (optional)',
  'fields.action': 'Action',
  'fields.stepMethod': 'How to complete this step',
  'stepMethod.online': 'Online',
  'stepMethod.in_person': 'In person',
  'stepMethod.app': 'Mobile app',
  'stepMethod.phone': 'By phone',
  'stepMethod.post': 'By post',
  'stepMethod.bank': 'Through a bank',
  'stepMethod.third_party': 'Through a third party',
  'fields.eligibility': 'Eligibility',
  'fields.searchTerms': 'Search terms',
  'fields.commonMistakes': 'Common mistakes',
  'fields.validFrom': 'Valid from',
  'fields.chargeType': 'Fee type',
  'fields.requirementLevel': 'Requirement level',
  'fields.noteKey': 'Note key (optional)',
  'fields.altText': 'Alt text',
  'fields.decorativeImage': 'Decorative image',
  'fields.appearance': 'Appearance',
  'fields.officerName': 'Name',
  'fields.assignedRole': 'Role',
  'fields.none': 'None',
  'fields.nameEn': 'Name (English)',
  'fields.nameSi': 'Name (Sinhala)',
  'fields.nameTa': 'Name (Tamil)',
  'fields.descEn': 'Description (English)',
  'fields.whereEn': 'Where to go (English)',
  'fields.whereSi': 'Where to go (Sinhala)',
  'fields.whereTa': 'Where to go (Tamil)',
  'fields.labelEn': 'Label (English)',
  'fields.labelSi': 'Label (Sinhala)',
  'fields.labelTa': 'Label (Tamil)',
  'fields.addressEn': 'Address (English)',
  'fields.addressSi': 'Address (Sinhala)',
  'fields.addressTa': 'Address (Tamil)',
  'fields.latitude': 'Latitude (optional)',
  'fields.mapsUrl': 'Location link (Google Maps)',
  'fields.longitude': 'Longitude (optional)',
  'fields.contactValue': 'Phone or link',
  'confirm.deleteTitle': 'Delete {item}?',
  'confirm.deleteBody': "This can't be undone.",
  'confirm.deleteInUseBody': "Can't be undone. Removed from {count} guide(s).",
  'confirm.archiveTitle': 'Archive {item}?',
  'confirm.archiveBody': 'You can restore it from the archive.',
  'confirm.leaveTitle': 'Leave without saving?',
  'confirm.leaveBody': 'You have unsaved changes.',
  'empty.noGuides': 'No guides yet',
  'empty.noContacts': 'No contacts yet',
  'empty.noAgencies': 'No departments yet',
  'empty.noDocuments': 'No documents yet',
  'empty.noSources': 'No sources yet',
  'empty.noMedia': 'No media yet',
  'empty.noReports': 'No activity yet',
  'empty.noReviewQueue': 'No guides in review',
  'empty.noMatches': 'No matching records found',
  'msg.guideCreated': 'Guide saved',
  'msg.guideSaved': 'Guide saved',
  'msg.guideArchived': 'Guide archived',
  'msg.guideDeleted': 'Guide deleted',
  'msg.guideApproved': 'Guide approved',
  'msg.guidePublished': 'Guide published',
  'msg.guideReturned': 'Guide returned to draft',
  'msg.guideSubmitted': 'Guide added to Reviews',
  'msg.documentSaved': 'Document saved',
  'msg.documentArchived': 'Document archived',
  'msg.documentRestored': 'Document restored',
  'msg.documentDeleted': 'Document deleted',
  'msg.contactSaved': 'Contact saved',
  'msg.contactArchived': 'Contact archived',
  'msg.contactRestored': 'Contact restored',
  'msg.contactDeleted': 'Contact deleted',
  'msg.contactVerified': 'Contact verified',
  'msg.agencySaved': 'Department saved',
  'msg.agencyArchived': 'Department archived',
  'msg.agencyRestored': 'Department restored',
  'msg.agencyDeleted': 'Department deleted',
  'msg.sourceSaved': 'Source saved',
  'msg.sourceArchived': 'Source archived',
  'msg.sourceRestored': 'Source restored',
  'msg.sourceDeleted': 'Source deleted',
  'msg.imageUploaded': 'Image uploaded',
  'msg.imageDeleted': 'Image deleted',
  'msg.blockRemoved': 'Block removed',
  'msg.sharedUpdated': 'Shared item updated',
  'msg.sharedAttached': 'Saved and attached',
  'msg.reloadedDisk': 'Reloaded saved guide',
  'msg.loadFailed': 'Could not load {items}. Select Refresh.',
  'msg.saveFailed': 'Could not save {item}. Check required fields.',
  'msg.deleteFailed': 'Could not delete {item}.',
  'msg.updateFailed': 'Could not update {item}.',
  'msg.uploadFailed': 'Upload failed. Use PNG, JPG, or WebP under 5 MB.',
  'msg.workflowBlocked': 'Action blocked. Check permissions.',
  'msg.publishBlocked': 'Cannot publish',
  'msg.invalidAmount': 'Fee not valid. Enter a number or Free.',
  'msg.invalidDuration': 'Duration not valid. Enter like 3–14 days.',
  'msg.invalidStepDuration': 'Enter a non-negative minimum and a maximum at least as large.',
  'msg.titleRequired': 'Title is required',
  'msg.slugAdjusted': 'Slug adjusted',
  'dashboard.totalGuides': 'Guides',
  'dashboard.publishedDraftSummary': '{published} published · {drafts} draft',
  'dashboard.reviewQueue': 'Reviews',
  'dashboard.openReviewQueue': 'Open',
  'dashboard.sharedRecords': 'Records',
  'dashboard.sharedSummary': '{agencies} departments · {contacts} contacts · {documents} docs',
  'dashboard.attentionNeeded': 'Alerts',
  'dashboard.viewReports': 'Reports',
  'dashboard.recentGuides': 'Recent',
  'dashboard.contentHealth': 'Checks',
  'dashboard.missingTranslations': 'Untranslated',
  'guides.filterPlaceholder': 'Search guides',
  'guides.allStatuses': 'All statuses',
  'guides.allCategories': 'All categories',
  'guides.stepsCount': '{count} steps',
  'contacts.filterPlaceholder': 'Search contacts',
  'contacts.allTypes': 'All types',
  'contacts.editTitle': 'Edit contact',
  'contacts.createTitle': 'Add contact',
  'contacts.possibleDuplicates': 'Similar contacts',
  'contacts.coordinatesHint': 'Optional GPS coordinates for Directions (e.g. 6.9001, 79.9182).',
  'contacts.invalidCoordinates': 'Enter both valid latitude (-90 to 90) and longitude (-180 to 180), or leave both blank.',
  'contacts.mapsUrlHint': 'Paste a Google Maps share link (e.g. https://maps.app.goo.gl/...). Used directly for Directions in the citizen app.',
  'contacts.invalidMapsUrl': 'Enter a valid HTTPS Google Maps link (e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/...).',
  'contacts.openInMaps': 'Open in Maps',
  'contacts.allAgencies': 'All departments',
  'agencies.filterPlaceholder': 'Search departments',
  'agencies.editTitle': 'Edit department',
  'agencies.createTitle': 'Add department',
  'agencies.linkedContacts': 'Linked contacts ({count})',
  'agencies.noLinkedContacts': 'No linked contacts yet',
  'agencies.manageContacts': 'Manage contacts',
  'documents.filterPlaceholder': 'Search documents',
  'documents.editTitle': 'Edit document',
  'documents.createTitle': 'Add document',
  'sources.filterPlaceholder': 'Search sources',
  'sources.editTitle': 'Edit source',
  'sources.createTitle': 'Add source',
  'media.noImage': 'No image',
  'reports.searchPlaceholder': 'Search reports',
  'reports.allTypes': 'All',
  'reports.colItem': 'Item',
  'reports.colType': 'Type',
  'reports.colAction': 'Action',
  'reports.colOwner': 'Owner',
  'reports.colDate': 'Date',
  'review.selfApprovalNote': 'Another reviewer must approve.',
  'settings.accountTitle': 'Account',
  'settings.readOnly': 'Read only',
  'settings.systemThemeTitle': 'Theme',
  'settings.themeLight': 'Light',
  'settings.themeDark': 'Dark',
  'search.placeholder': 'Search',
  'search.sectionGuides': 'Guides ({count})',
  'search.sectionContacts': 'Contacts ({count})',
  'search.sectionAgencies': 'Departments ({count})',
  'search.sectionDocuments': 'Documents ({count})',
  'search.sectionSources': 'Sources ({count})',
  'usage.badge': 'Used in {count} guides',
  'usage.badgeSingle': 'Used in 1 guide',
  'usage.badgeShort': 'Used in {count}',
  'usage.modalTitle': 'Guides using {item}',
  'usage.empty': 'Not used in any guide',
  'newGuide.title': 'Create guide',
  'newGuide.titlePlaceholder': 'TIN registration',
  'newGuide.servicePlaceholder': 'Taxpayer ID',
  'newGuide.chooseTemplate': 'Template',
  'newGuide.blankTitle': 'Blank guide',
  'editor.untitled': 'Untitled guide',
  'editor.basicsTitle': 'Details',
  'editor.languageStatus': 'Status',
  'editor.guideStatus': 'Guide status',
  'editor.contentBlocks': 'Blocks ({count})',
  'editor.slugLockedHint': 'Locked after publish',
  'editor.slugAutoHint': 'Auto from title',
  'editor.conflictTitle': 'Edit conflict',
  'editor.conflictBody': 'Another edit was saved at {time}. Reload or overwrite.',
  'editor.selfApprovalBanner': 'Another reviewer must approve.',
  'editor.enFallbackLabel': 'EN fallback',
  'editor.calloutStyle': 'Callout style',
  'editor.calloutWarning': 'Warning',
  'editor.calloutTip': 'Tip',
  'editor.calloutInfo': 'Information',
  'editor.calloutHeading': 'Heading',
  'editor.calloutMessage': 'Message',
  'editor.question': 'Question',
  'editor.answer': 'Answer',
  'editor.stepHeading': 'Step {order} title',
  'editor.stepInstructions': 'Instructions',
  'editor.stepWarnings': 'Step warnings',
  'editor.stepImages': 'Step images',
  'editor.feeNote': 'Fee note',
  'editor.pickerPlaceholder': 'Search',
  'editor.createNewKind': 'Create new {kind}',
  'editor.duplicateCheck': 'Similar records',
  'editor.perLineHint': 'One per line',
  'editor.commaHint': 'Comma separated',
  'editor.formattingToolbar': 'Formatting options',
  'editor.bold': 'Bold',
  'editor.italic': 'Italic',
  'editor.bulletList': 'Bullet list',
  'editor.numberedList': 'Numbered list',
  'editor.addLink': 'Add link',
  'editor.removeLink': 'Remove link',
  'editor.infoCallout': 'Info',
  'editor.richPlaceholder': 'Instructions',
  'preview.viewport': 'Preview size',
  'preview.phone': 'Phone',
  'preview.desktop': 'Desktop',
  'preview.theme': 'Preview theme',
  'preview.light': 'Light',
  'preview.dark': 'Dark',
  'preview.language': 'Preview language',
  'preview.guide': 'Guide preview',
  'citizen.guideLabel': 'Guide',
  'citizen.stepLabel': 'Step',
  'citizen.saveGuide': 'Save guide',
  'citizen.saved': 'Saved',
  'citizen.share': 'Share',
  'citizen.openOfficialSite': 'Open official site',
  'citizen.officialConfirmed': 'Official confirmed',
  'citizen.needsReview': 'Needs review',
  'citizen.unverifiedSource': 'Unverified source',
  'citizen.confirmOfficialNotice':
    'Confirm these details with the official source before applying.',
  'citizen.verified': 'Verified',
  'citizen.expectedOutcome': 'What you will receive',
  'citizen.reportIssue': 'Report outdated info',
  'citizen.refresh': 'Refresh',
  'citizen.infoOnlyNotice':
    'Independent citizen guide — confirm final deadlines and fees with the issuing office.',
  'citizen.estCost': 'Fees',
  'citizen.estTime': 'Processing time',
  'citizen.whoCanApply': 'Who can apply',
  'citizen.requiredDocs': 'Required documents',
  'citizen.whereToGo': 'Where to go',
  'citizen.stepsTitle': 'Steps',
  'citizen.officialLink': 'Official link',
  'citizen.feesTitle': 'Fees',
  'citizen.contactsTitle': 'Contact',
  'citizen.faqTitle': 'Common questions',
  'citizen.relatedTitle': 'Related guides',
  'citizen.sourcesTitle': 'Sources',
  'citizen.callNow': 'Call',
  'citizen.free': 'Free',
  'citizen.enFallback': 'EN fallback',
  'citizen.varies': 'Varies',
  'citizen.summaryPlaceholder': 'Guide summary appears here',
  'template.apply': 'Apply',
  'template.renew': 'Renew',
  'template.replace': 'Replace',
  'template.install': 'Install app',
  'template.pay': 'Pay fee',
  'block.step': 'Step',
  'block.document': 'Document',
  'block.fee': 'Fee',
  'block.callout': 'Warning',
  'block.contact': 'Contact',
  'block.media': 'Media',
  'block.faq': 'Question',
  'editor.moreOptions': 'More options',
  'editor.dragBlock': 'Reorder',
  'auth.signIn': 'Sign in',
  'auth.organization': 'Government Information Center',
  'auth.signingIn': 'Signing in',
  'auth.signOut': 'Sign out',
  'auth.username': 'Email or username',
  'auth.password': 'Password',
  'auth.showPassword': 'Show password',
  'auth.hidePassword': 'Hide password',
  'auth.invalidCredentials': 'Incorrect username or password',
  'auth.unavailable': 'Sign-in is temporarily unavailable. Try again.',
  'auth.rateLimited': 'Too many attempts. Try again in {count} minutes',
  'auth.rateLimitedOne': 'Too many attempts. Try again in 1 minute',
  'auth.sessionExpired': 'Session expired',
  'nav.trash': 'Trash',
  'editor.readinessIssues': '{count} item(s) to fix before publishing',
  'confirm.moveToTrashBody': 'This item will be moved to Trash where a Super Admin can restore it.',
  'msg.movedToTrash': 'Moved to Trash',
  'settings.staffTitle': 'Staff & Roles',
  'settings.staffSubtitle': 'Add editors, change roles, or disable accounts.',
  'settings.staffShort': 'Staff',
  'settings.addUser': 'Add staff',
  'settings.addUserTitle': 'Add staff member',
  'settings.createUser': 'Create account',
  'settings.loadingUsers': 'Loading staff accounts…',
  'settings.noUsers': 'No staff accounts found.',
  'settings.usersLoadFailed': 'Could not load staff accounts',
  'settings.userCreated': 'Staff account created',
  'settings.userCreateFailed': 'Could not create staff account',
  'settings.userUpdated': 'Staff account updated',
  'settings.userUpdateFailed': 'Could not update staff account',
  'settings.disabled': 'Disabled',
  'settings.disableUser': 'Disable',
  'settings.enableUser': 'Enable',
  'settings.sendReset': 'Reset password',
  'settings.resetSent': 'Password reset email sent',
  'settings.resetFailed': 'Could not send reset email',
  'settings.roleHelp': 'Author: add guides only · Admin: approve & publish (no delete) · Super Admin: full access including delete & staff',
  'trash.subtitle': 'Archived items can be restored or permanently removed by a Super Admin.',
  'trash.loading': 'Loading trash…',
  'trash.empty': 'Trash is empty',
  'trash.restored': 'Item restored',
  'trash.restoreFailed': 'Could not restore item',
  'trash.permanentlyDeleted': 'Permanently deleted',
  'trash.deleteForever': 'Delete forever',
  'trash.deleteForeverBody': 'This permanently deletes the item and cannot be undone.',
  'trash.superAdminOnly': 'Only a Super Admin can access Trash.',
  'editor.aiTranslate': 'AI Translate',
  'editor.aiTranslating': 'Translating…',
  'editor.aiTranslateEmpty': 'Add content in this language tab before translating.',
  'editor.aiTranslateComplete': 'Translation complete',
  'editor.aiTranslateDone': 'Translated into {first} & {second}. Saved as Draft.',
  'editor.aiTranslateFailed': 'AI translation failed',
} as const;

export type TranslationKey = keyof typeof en;

const si: Record<TranslationKey, string> = {
  'app.name': 'Taprofind',
  'app.quickSearch': 'ඉක්මන් සෙවුම',
  'app.roleLabel': 'භූමිකාව',
  'app.skipToContent': 'ප්‍රධාන අන්තර්ගතයට යන්න',
  'app.openMenu': 'සංචාලන මෙනුව විවෘත කරන්න',
  'app.closeMenu': 'සංචාලන මෙනුව වසන්න',
  'app.primaryNav': 'ප්‍රධාන සංචාලනය',
  'app.offlineBanner': 'ඔබ නොබැඳිව ඇත. වෙනස්කම් සුරැකීමට නැවත සම්බන්ධ වන්න.',
  'nav.dashboard': 'උපකරණ පුවරුව',
  'app.pageNotFound': 'පිටුව හමු නොවීය',
  'nav.guides': 'මාර්ගෝපදේශ',
  'nav.contacts': 'සම්බන්ධතා',
  'nav.agencies': 'දෙපාර්තමේන්තු',
  'nav.documents': 'ලේඛන',
  'nav.sources': 'මූලාශ්‍ර',
  'nav.media': 'මාධ්‍ය',
  'nav.reviewQueue': 'සමාලෝචන', // needs review
  'nav.reports': 'වාර්තා',
  'nav.settings': 'සැකසුම්',
  'actions.create': 'සාදන්න',
  'actions.edit': 'සංස්කරණය',
  'actions.saveDraft': 'කෙටුම්පත සුරකින්න',
  'actions.delete': 'මකන්න',
  'actions.remove': 'ඉවත් කරන්න',
  'actions.archive': 'සංරක්ෂණය',
  'actions.restore': 'ප්‍රතිසාධනය',
  'actions.search': 'සොයන්න',
  'actions.retry': 'නැවත උත්සාහ කරන්න',
  'search.failed': 'සෙවුම තාවකාලිකව ලබා ගත නොහැක.',
  'actions.filter': 'පෙරහන්',
  'actions.clearFilters': 'පෙරහන් ඉවත් කරන්න',
  'actions.cancel': 'අවලංගු කරන්න',
  'actions.close': 'වසන්න',
  'actions.publishGuide': 'පළ කරන්න', // needs review
  'actions.republish': 'නැවත පළ කරන්න',
  'actions.addImageLink': 'රූප සබැඳිය එක් කරන්න',
  'fields.imageUrl': 'රූප URL එක',
  'confirm.linkedRecord': 'මකා දැමීමට පෙර අයිතමය මාර්ගෝපදේශවලින් ඉවත් කරන්න.',
  'actions.uploadImage': 'රූපය උඩුගත කරන්න',
  'actions.copy': 'පිටපත් කරන්න',
  'actions.copied': 'පිටපත් විය',
  'actions.refresh': 'නැවුම් කරන්න',
  'actions.undo': 'අවලංගු කරන්න',
  'actions.stay': 'රැඳී සිටින්න',
  'actions.leave': 'පිටවන්න',
  'actions.apply': 'යොදන්න',
  'actions.createGuide': 'මාර්ගෝපදේශය සාදන්න',
  'actions.browseGuides': 'මාර්ගෝපදේශ බලන්න',
  'actions.openEditor': 'සංස්කරණය', // needs review
  'actions.addContact': 'සම්බන්ධතාව එක් කරන්න',
  'actions.addAgency': 'දෙපාර්තමේන්තුව එක් කරන්න',
  'actions.addDocument': 'ලේඛනය එක් කරන්න',
  'actions.addSource': 'මූලාශ්‍රය එක් කරන්න',
  'actions.saveGuide': 'මාර්ගෝපදේශය සුරකින්න',
  'actions.saveContact': 'සම්බන්ධතාව සුරකින්න',
  'actions.saveAgency': 'දෙපාර්තමේන්තුව සුරකින්න',
  'actions.saveDocument': 'ලේඛනය සුරකින්න',
  'actions.saveSource': 'මූලාශ්‍රය සුරකින්න',
  'actions.saveChanges': 'වෙනස්කම් සුරකින්න',
  'actions.createAndAttach': 'සාදා අමුණන්න',
  'actions.verifyToday': 'අද තහවුරු කරන්න',
  'actions.submitGuide': 'ඉදිරිපත් කරන්න',
  'actions.addStepDetail': 'විස්තරයක් එක් කරන්න',
  'actions.removeStepDetail': '{detail} ඉවත් කරන්න',
  'actions.requestChanges': 'ආපසු යවන්න', // needs review
  'actions.approveGuide': 'අනුමත කරන්න', // needs review
  'actions.addBlock': 'කොටසක් එක් කරන්න',
  'actions.addWarning': 'අවවාදයක් එක් කරන්න',
  'actions.reloadDisk': 'නැවත පූරණය', // needs review
  'actions.overwriteDisk': 'උඩින් ලියන්න', // needs review
  'actions.dismiss': 'ඉවත් කරන්න',
  'actions.viewAll': 'සියල්ල', // needs review
  'status.draft': 'කෙටුම්පත',
  'status.in_review': 'සමාලෝචනයේ',
  'status.approved': 'අනුමතයි',
  'status.published': 'පළ කළා',
  'status.archived': 'සංරක්ෂිතයි',
  'status.deprecated': 'යල් පැන ඇත',
  'status.active': 'සක්‍රීයයි',
  'status.missing': 'නොමැත',
  'states.loadingGuides': 'මාර්ගෝපදේශ පූරණය වෙමින්',
  'states.loadingDocuments': 'ලේඛන පූරණය වෙමින්',
  'states.loadingContacts': 'සම්බන්ධතා පූරණය වෙමින්',
  'states.loadingAgencies': 'දෙපාර්තමේන්තු පූරණය වෙමින්',
  'states.loadingSources': 'මූලාශ්‍ර පූරණය වෙමින්',
  'states.loadingMedia': 'මාධ්‍ය පූරණය වෙමින්',
  'states.loadingReports': 'වාර්තා පූරණය වෙමින්',
  'states.loadingQueue': 'සමාලෝචන පෝලිම පූරණය වෙමින්',
  'states.loadingGuide': 'මාර්ගෝපදේශය පූරණය වෙමින්',
  'states.loadingSnapshot': 'අනුවාදය පූරණය වෙමින්',
  'states.searching': 'සොයමින්',
  'states.saving': 'සුරකිමින්',
  'states.uploading': 'උඩුගත වෙමින්',
  'states.creating': 'සාදමින්',
  'states.restoring': 'ප්‍රතිසාධනය වෙමින්',
  'states.savedJustNow': 'සුරකින ලදී',
  'states.savedAgoSec': 'තත්පර {count}කට පෙර සුරැකුණි',
  'states.savedAgoMin': 'මිනිත්තු {count}කට පෙර සුරැකුණි',
  'states.unsavedAuto': 'වෙනස්කම් සුරකිමින්',
  'states.unsavedPublished': 'සුරැකි නැති වෙනස්කම්', // needs review
  'states.upToDate': 'සුරකින ලදී',
  'states.noResults': 'ප්‍රතිඵල නොමැත',
  'states.noResultsFor': "'{query}' සඳහා ප්‍රතිඵල නොමැත",
  'fields.title': 'මාතෘකාව',
  'fields.summary': 'සාරාංශය',
  'fields.category': 'ප්‍රවර්ගය',
  'fields.type': 'වර්ගය',
  'fields.language': 'භාෂාව',
  'fields.owner': 'හිමිකරු',
  'fields.lastUpdated': 'අවසන් යාවත්කාලීනය',
  'fields.lastVerified': 'අවසන් වරට තහවුරු කළේ',
  'fields.slug': 'URL නාමය',
  'fields.source': 'මූලාශ්‍රය',
  'fields.link': 'සබැඳිය',
  'fields.phone': 'දුරකථනය',
  'fields.email': 'විද්‍යුත් තැපෑල',
  'fields.openingHours': 'විවෘත වේලාවන්',
  'fields.fee': 'ගාස්තුව',
  'fields.duration': 'කාලසීමාව',
  'fields.durationMin': 'අවමය',
  'fields.durationMax': 'උපරිමය (විකල්ප)',
  'fields.durationUnit': 'ඒකකය',
  'fields.savedDuration': 'සුරැකි කාලසීමාව: {duration}',
  'durationUnit.minutes': 'මිනිත්තු',
  'durationUnit.hours': 'පැය',
  'durationUnit.days': 'දින',
  'fields.serviceName': 'සේවාව', // needs review
  'fields.variant': 'ප්‍රභේදය',
  'fields.agency': 'දෙපාර්තමේන්තුව',
  'fields.agencies': 'දෙපාර්තමේන්තු',
  'fields.officialLink': 'නිල සබැඳිය',
  'fields.officialSources': 'මූලාශ්‍ර', // needs review
  'fields.whereToGo': 'යා යුතු ස්ථානය',
  'fields.howToGetGuide': 'අදාළ මාර්ගෝපදේශය (විකල්ප)',
  'fields.action': 'ක්‍රියාව',
  'fields.stepMethod': 'මෙම පියවර සම්පූර්ණ කරන ආකාරය',
  'stepMethod.online': 'මාර්ගගතව',
  'stepMethod.in_person': 'පෞද්ගලිකව පැමිණ',
  'stepMethod.app': 'ජංගම යෙදුමෙන්',
  'stepMethod.phone': 'දුරකථනයෙන්',
  'stepMethod.post': 'තැපෑලෙන්',
  'stepMethod.bank': 'බැංකුවක් හරහා',
  'stepMethod.third_party': 'තුන්වන පාර්ශ්වයක් හරහා',
  'fields.eligibility': 'සුදුසුකම්', // needs review
  'fields.searchTerms': 'සෙවුම් පද',
  'fields.commonMistakes': 'සාමාන්‍ය වැරදි',
  'fields.validFrom': 'වලංගු ආරම්භය',
  'fields.chargeType': 'ගාස්තු වර්ගය',
  'fields.requirementLevel': 'අවශ්‍යතා මට්ටම',
  'fields.noteKey': 'සටහන් යතුර (විකල්ප)',
  'fields.altText': 'විකල්ප පෙළ',
  'fields.decorativeImage': 'සැරසිලි රූපය', // needs review
  'fields.appearance': 'පෙනුම',
  'fields.officerName': 'නම', // needs review
  'fields.assignedRole': 'භූමිකාව', // needs review
  'fields.none': 'නැත',
  'fields.nameEn': 'නම (ඉංග්‍රීසි)',
  'fields.nameSi': 'නම (සිංහල)',
  'fields.nameTa': 'නම (දෙමළ)',
  'fields.descEn': 'විස්තරය (ඉංග්‍රීසි)',
  'fields.whereEn': 'යා යුතු ස්ථානය (ඉංග්‍රීසි)',
  'fields.whereSi': 'යා යුතු ස්ථානය (සිංහල)',
  'fields.whereTa': 'යා යුතු ස්ථානය (දෙමළ)',
  'fields.labelEn': 'ලේබලය (ඉංග්‍රීසි)',
  'fields.labelSi': 'ලේබලය (සිංහල)',
  'fields.labelTa': 'ලේබලය (දෙමළ)',
  'fields.addressEn': 'ලිපිනය (ඉංග්‍රීසි)',
  'fields.addressSi': 'ලිපිනය (සිංහල)',
  'fields.addressTa': 'ලිපිනය (දෙමළ)',
  'fields.latitude': 'අක්ෂාංශය (විකල්ප)',
  'fields.mapsUrl': 'ස්ථාන සබැඳිය (Google Maps)',
  'fields.longitude': 'දේශාංශය (විකල්ප)',
  'fields.contactValue': 'දුරකථන හෝ සබැඳිය', // needs review
  'confirm.deleteTitle': '{item} මකන්නද?',
  'confirm.deleteBody': 'මෙය අහෝසි කළ නොහැක.',
  'confirm.deleteInUseBody': 'ආපසු හැරවිය නොහැක. මාර්ගෝපදේශ {count} කින් ඉවත් කෙරේ.', // needs review
  'confirm.archiveTitle': '{item} සංරක්ෂණය කරන්නද?',
  'confirm.archiveBody': 'ඔබට එය සංරක්ෂිතයෙන් ප්‍රතිසාධනය කළ හැක.',
  'confirm.leaveTitle': 'සුරැකීමෙන් තොරව පිටවන්නද?',
  'confirm.leaveBody': 'සුරැකි නැති වෙනස්කම් ඇත.',
  'empty.noGuides': 'තවම මාර්ගෝපදේශ නොමැත',
  'empty.noContacts': 'තවම සම්බන්ධතා නොමැත',
  'empty.noAgencies': 'තවම දෙපාර්තමේන්තු නොමැත',
  'empty.noDocuments': 'තවම ලේඛන නොමැත',
  'empty.noSources': 'තවම මූලාශ්‍ර නොමැත',
  'empty.noMedia': 'තවම මාධ්‍ය නොමැත',
  'empty.noReports': 'තවම ක්‍රියාකාරකම් නොමැත',
  'empty.noReviewQueue': 'සමාලෝචනයේ මාර්ගෝපදේශ නොමැත',
  'empty.noMatches': 'ගැළපෙන වාර්තා හමු නොවීය',
  'msg.guideCreated': 'මාර්ගෝපදේශය සුරකින ලදී',
  'msg.guideSaved': 'මාර්ගෝපදේශය සුරකින ලදී',
  'msg.guideArchived': 'මාර්ගෝපදේශය සංරක්ෂණය කළා',
  'msg.guideDeleted': 'මාර්ගෝපදේශය මකා දැමුණා',
  'msg.guideApproved': 'මාර්ගෝපදේශය අනුමත කළා',
  'msg.guidePublished': 'මාර්ගෝපදේශය පළ කළා',
  'msg.guideReturned': 'කෙටුම්පතට ආපසු යවන ලදී',
  'msg.guideSubmitted': 'මාර්ගෝපදේශය සමාලෝචන ලැයිස්තුවට එක් කරන ලදී',
  'msg.documentSaved': 'ලේඛනය සුරකින ලදී',
  'msg.documentArchived': 'ලේඛනය සංරක්ෂණය කළා',
  'msg.documentRestored': 'ලේඛනය ප්‍රතිසාධනය කළා',
  'msg.documentDeleted': 'ලේඛනය මකා දැමුණා',
  'msg.contactSaved': 'සම්බන්ධතාව සුරකින ලදී',
  'msg.contactArchived': 'සම්බන්ධතාව සංරක්ෂණය කළා',
  'msg.contactRestored': 'සම්බන්ධතාව ප්‍රතිසාධනය කළා',
  'msg.contactDeleted': 'සම්බන්ධතාව මකා දැමුණා',
  'msg.contactVerified': 'සම්බන්ධතාව තහවුරු කළා',
  'msg.agencySaved': 'දෙපාර්තමේන්තුව සුරකින ලදී',
  'msg.agencyArchived': 'දෙපාර්තමේන්තුව සංරක්ෂණය කළා',
  'msg.agencyRestored': 'දෙපාර්තමේන්තුව ප්‍රතිසාධනය කළා',
  'msg.agencyDeleted': 'දෙපාර්තමේන්තුව මකා දැමුණා',
  'msg.sourceSaved': 'මූලාශ්‍රය සුරකින ලදී',
  'msg.sourceArchived': 'මූලාශ්‍රය සංරක්ෂණය කළා',
  'msg.sourceRestored': 'මූලාශ්‍රය ප්‍රතිසාධනය කළා',
  'msg.sourceDeleted': 'මූලාශ්‍රය මකා දැමුණා',
  'msg.imageUploaded': 'රූපය උඩුගත කළා',
  'msg.imageDeleted': 'රූපය මකා දැමුණා',
  'msg.blockRemoved': 'කොටස ඉවත් කළා',
  'msg.sharedUpdated': 'හවුල් අයිතමය යාවත්කාලීන කළා',
  'msg.sharedAttached': 'සුරැකි අමුණන ලදී', // needs review
  'msg.reloadedDisk': 'සුරැකි මාර්ගෝපදේශය පූරණය විය',
  'msg.loadFailed': '{items} පූරණය අසාර්ථකයි. නැවුම් කරන්න.', // needs review
  'msg.saveFailed': '{item} සුරැකීම අසාර්ථකයි. අවශ්‍ය ක්ෂේත්‍ර පරීක්ෂා කරන්න.', // needs review
  'msg.deleteFailed': '{item} මැකීම අසාර්ථකයි.', // needs review
  'msg.updateFailed': '{item} යාවත්කාලීන අසාර්ථකයි.', // needs review
  'msg.uploadFailed': 'උඩුගත අසාර්ථකයි. 5 MB ට අඩු PNG, JPG, හෝ WebP භාවිතා කරන්න.', // needs review
  'msg.workflowBlocked': 'ක්‍රියාව අවහිරයි. අවසර පරීක්ෂා කරන්න.', // needs review
  'msg.publishBlocked': 'ප්‍රකාශ කළ නොහැක',
  'msg.invalidAmount': 'ගාස්තුව වලංගු නැත. අංකයක් හෝ Free ඇතුළත් කරන්න.', // needs review
  'msg.invalidDuration': 'කාලය වලංගු නැත. 3–14 දින ලෙස ඇතුළත් කරන්න.', // needs review
  'msg.invalidStepDuration': 'ශූන්‍යය හෝ ඊට වැඩි අවමයක් සහ ඊට නොඅඩු උපරිමයක් ඇතුළත් කරන්න.',
  'msg.titleRequired': 'මාතෘකාව අවශ්‍යයි',
  'msg.slugAdjusted': 'Slug සකස් කෙරිණි', // needs review
  'dashboard.totalGuides': 'මාර්ගෝපදේශ', // needs review
  'dashboard.publishedDraftSummary': 'පළ කළ {published} · කෙටුම්පත් {drafts}', // needs review
  'dashboard.reviewQueue': 'සමාලෝචන', // needs review
  'dashboard.openReviewQueue': 'විවෘත', // needs review
  'dashboard.sharedRecords': 'වාර්තා', // needs review
  'dashboard.sharedSummary': 'දෙපාර්තමේන්තු {agencies} · සම්බන්ධතා {contacts} · ලේඛන {documents}', // needs review
  'dashboard.attentionNeeded': 'ඇඟවීම්', // needs review
  'dashboard.viewReports': 'වාර්තා', // needs review
  'dashboard.recentGuides': 'මෑත', // needs review
  'dashboard.contentHealth': 'පරීක්ෂා', // needs review
  'dashboard.missingTranslations': 'පරිවර්තන නැති', // needs review
  'guides.filterPlaceholder': 'මාර්ගෝපදේශ සොයන්න', // needs review
  'guides.allStatuses': 'සියලු තත්ත්වයන්',
  'guides.allCategories': 'සියලු ප්‍රවර්ග',
  'guides.stepsCount': 'පියවර {count}',
  'contacts.filterPlaceholder': 'සම්බන්ධතා සොයන්න', // needs review
  'contacts.allTypes': 'සියලු වර්ග',
  'contacts.editTitle': 'සම්බන්ධතාව සංස්කරණය',
  'contacts.createTitle': 'සම්බන්ධතාව එක් කරන්න',
  'contacts.possibleDuplicates': 'සමාන සම්බන්ධතා', // needs review
  'contacts.coordinatesHint': 'දිශාවන් සඳහා විකල්ප GPS ඛණ්ඩාංක (උදා: 6.9001, 79.9182).',
  'contacts.invalidCoordinates': 'වලංගු අක්ෂාංශ (-90 සිට 90) සහ දේශාංශ (-180 සිට 180) දෙකම ඇතුළත් කරන්න, නැතහොත් දෙකම හිස්ව තබන්න.',
  'contacts.mapsUrlHint': 'Google Maps සබැඳියක් අලවන්න (උදා: https://maps.app.goo.gl/...). පුරවැසි යෙදුමේ දිශාවන් සඳහා සෘජුවම භාවිතා වේ.',
  'contacts.invalidMapsUrl': 'වලංගු HTTPS Google Maps සබැඳියක් ඇතුළත් කරන්න (උදා: https://maps.app.goo.gl/...).',
  'contacts.openInMaps': 'සිතියමේ විවෘත කරන්න',
  'contacts.allAgencies': 'සියලු දෙපාර්තමේන්තු',
  'agencies.filterPlaceholder': 'දෙපාර්තමේන්තු සොයන්න', // needs review
  'agencies.editTitle': 'දෙපාර්තමේන්තුව සංස්කරණය',
  'agencies.createTitle': 'දෙපාර්තමේන්තුව එක් කරන්න',
  'agencies.linkedContacts': 'සම්බන්ධිත සම්බන්ධතා ({count})',
  'agencies.noLinkedContacts': 'සම්බන්ධිත සම්බන්ධතා තවම නැත',
  'agencies.manageContacts': 'සම්බන්ධතා කළමනාකරණය',
  'documents.filterPlaceholder': 'ලේඛන සොයන්න', // needs review
  'documents.editTitle': 'ලේඛනය සංස්කරණය',
  'documents.createTitle': 'ලේඛනය එක් කරන්න',
  'sources.filterPlaceholder': 'මූලාශ්‍ර සොයන්න', // needs review
  'sources.editTitle': 'මූලාශ්‍රය සංස්කරණය',
  'sources.createTitle': 'මූලාශ්‍රය එක් කරන්න',
  'media.noImage': 'රූපයක් නැත',
  'reports.searchPlaceholder': 'වාර්තා සොයන්න', // needs review
  'reports.allTypes': 'සියල්ල',
  'reports.colItem': 'අයිතමය',
  'reports.colType': 'වර්ගය',
  'reports.colAction': 'ක්‍රියාව',
  'reports.colOwner': 'හිමිකරු',
  'reports.colDate': 'දිනය',
  'review.selfApprovalNote': 'වෙනත් සමාලෝචකයෙකු අනුමත කළ යුතුය.', // needs review
  'settings.accountTitle': 'ගිණුම',
  'settings.readOnly': 'කියවීමට පමණි',
  'settings.systemThemeTitle': 'තේමාව', // needs review
  'settings.themeLight': 'ආලෝක', // needs review
  'settings.themeDark': 'අඳුරු', // needs review
  'search.placeholder': 'සොයන්න', // needs review
  'search.sectionGuides': 'මාර්ගෝපදේශ ({count})',
  'search.sectionContacts': 'සම්බන්ධතා ({count})',
  'search.sectionAgencies': 'දෙපාර්තමේන්තු ({count})',
  'search.sectionDocuments': 'ලේඛන ({count})',
  'search.sectionSources': 'මූලාශ්‍ර ({count})',
  'usage.badge': 'මාර්ගෝපදේශ {count}ක භාවිතා වේ',
  'usage.badgeSingle': 'මාර්ගෝපදේශ 1ක භාවිතා වේ',
  'usage.badgeShort': '{count}ක භාවිතා වේ',
  'usage.modalTitle': '{item} භාවිතා කරන මාර්ගෝපදේශ',
  'usage.empty': 'කිසිදු මාර්ගෝපදේශයක භාවිතා නොවේ',
  'newGuide.title': 'මාර්ගෝපදේශය සාදන්න',
  'newGuide.titlePlaceholder': 'TIN ලියාපදිංචිය', // needs review
  'newGuide.servicePlaceholder': 'බදු හඳුනාගැනීම', // needs review
  'newGuide.chooseTemplate': 'අච්චුව',
  'newGuide.blankTitle': 'හිස් මාර්ගෝපදේශය',
  'editor.untitled': 'මාතෘකාවක් නැති මාර්ගෝපදේශය',
  'editor.basicsTitle': 'විස්තර', // needs review
  'editor.languageStatus': 'තත්ත්වය', // needs review
  'editor.guideStatus': 'මාර්ගෝපදේශ තත්ත්වය',
  'editor.contentBlocks': 'කොටස් ({count})', // needs review
  'editor.slugLockedHint': 'පළ කිරීමෙන් පසු අගුළු දැමේ', // needs review
  'editor.slugAutoHint': 'මාතෘකාවෙන් ස්වයංක්‍රීයව', // needs review
  'editor.conflictTitle': 'සංස්කරණ ගැටුම', // needs review
  'editor.conflictBody': 'වෙනත් සංස්කරණයක් {time} ට සුරකින ලදී. නැවත පූරණය කරන්න හෝ උඩින් ලියන්න.',
  'editor.selfApprovalBanner': 'වෙනත් සමාලෝචකයෙකු අනුමත කළ යුතුය.', // needs review
  'editor.enFallbackLabel': 'EN fallback',
  'editor.calloutStyle': 'පණිවිඩ වර්ගය',
  'editor.calloutWarning': 'අවවාදය',
  'editor.calloutTip': 'ඉඟිය',
  'editor.calloutInfo': 'තොරතුරු',
  'editor.calloutHeading': 'මාතෘකාව',
  'editor.calloutMessage': 'පණිවිඩය',
  'editor.question': 'ප්‍රශ්නය',
  'editor.answer': 'පිළිතුර',
  'editor.stepHeading': 'පියවර {order} මාතෘකාව',
  'editor.stepInstructions': 'උපදෙස්',
  'editor.stepWarnings': 'පියවර අවවාද',
  'editor.stepImages': 'පියවර රූප',
  'editor.feeNote': 'ගාස්තු සටහන',
  'editor.pickerPlaceholder': 'සොයන්න', // needs review
  'editor.createNewKind': 'නව {kind} සාදන්න',
  'editor.duplicateCheck': 'සමාන වාර්තා', // needs review
  'editor.perLineHint': 'පේළියකට එක බැගින්',
  'editor.commaHint': 'කොමාවෙන් වෙන් කරන්න',
  'editor.formattingToolbar': 'ආකෘතිකරණ විකල්ප',
  'editor.bold': 'තද අකුරු',
  'editor.italic': 'ඇල අකුරු',
  'editor.bulletList': 'ලකුණු කළ ලැයිස්තුව',
  'editor.numberedList': 'අංක කළ ලැයිස්තුව',
  'editor.addLink': 'සබැඳිය එක් කරන්න', // needs review
  'editor.removeLink': 'සබැඳිය ඉවත් කරන්න',
  'editor.infoCallout': 'තොරතුරු',
  'editor.richPlaceholder': 'උපදෙස්', // needs review
  'preview.viewport': 'පෙරදසුන් ප්‍රමාණය',
  'preview.phone': 'දුරකථනය',
  'preview.desktop': 'පරිගණකය',
  'preview.theme': 'පෙරදසුන් තේමාව',
  'preview.light': 'ආලෝක',
  'preview.dark': 'අඳුරු',
  'preview.language': 'පෙරදසුන් භාෂාව',
  'preview.guide': 'මාර්ගෝපදේශ පෙරදසුන',
  'citizen.guideLabel': 'මාර්ගෝපදේශය',
  'citizen.stepLabel': 'පියවර',
  'citizen.saveGuide': 'සුරකින්න',
  'citizen.saved': 'සුරකින ලදී',
  'citizen.share': 'බෙදාගන්න',
  'citizen.openOfficialSite': 'නිල වෙබ් අඩවිය විවෘත කරන්න',
  'citizen.officialConfirmed': 'නිල වශයෙන් තහවුරු කර ඇත',
  'citizen.needsReview': 'සමාලෝචනය අවශ්‍යයි',
  'citizen.unverifiedSource': 'තහවුරු නොකළ මූලාශ්‍රය',
  'citizen.confirmOfficialNotice':
    'අයදුම් කිරීමට පෙර නිල මූලාශ්‍රය සමඟ මෙම තොරතුරු තහවුරු කරගන්න.',
  'citizen.verified': 'තහවුරු කළ දිනය',
  'citizen.expectedOutcome': 'ඔබට ලැබෙන ප්‍රතිඵලය',
  'citizen.reportIssue': 'යල් පැන ගිය තොරතුරු වාර්තා කරන්න',
  'citizen.refresh': 'නැවුම් කරන්න',
  'citizen.infoOnlyNotice': 'තොරතුරු මාර්ගෝපදේශයක් පමණි. නිල ආයතනය සමඟ වත්මන් ගාස්තු තහවුරු කර ගන්න.',
  'citizen.estCost': 'ගාස්තු',
  'citizen.estTime': 'ගතවන කාලය',
  'citizen.whoCanApply': 'අයදුම් කළ හැක්කේ කාටද',
  'citizen.requiredDocs': 'අවශ්‍ය ලේඛන',
  'citizen.whereToGo': 'යා යුතු ස්ථානය',
  'citizen.stepsTitle': 'පියවර',
  'citizen.officialLink': 'නිල සබැඳිය',
  'citizen.feesTitle': 'ගාස්තු',
  'citizen.contactsTitle': 'සම්බන්ධතා',
  'citizen.faqTitle': 'පොදු ප්‍රශ්න',
  'citizen.relatedTitle': 'අදාළ මාර්ගෝපදේශ',
  'citizen.sourcesTitle': 'මූලාශ්‍ර',
  'citizen.callNow': 'අමතන්න',
  'citizen.free': 'නොමිලේ',
  'citizen.enFallback': 'EN fallback',
  'citizen.varies': 'වෙනස් වේ',
  'citizen.summaryPlaceholder': 'මාර්ගෝපදේශ සාරාංශය මෙහි පෙන්වයි',
  'template.apply': 'අයදුම්', // needs review
  'template.renew': 'අලුත් කිරීම', // needs review
  'template.replace': 'ප්‍රතිස්ථාපනය', // needs review
  'template.install': 'යෙදුම ස්ථාපනය', // needs review
  'template.pay': 'ගාස්තු ගෙවීම', // needs review
  'block.step': 'පියවර', // needs review
  'block.document': 'ලේඛනය', // needs review
  'block.fee': 'ගාස්තුව', // needs review
  'block.callout': 'අවවාදය', // needs review
  'block.contact': 'සම්බන්ධතාව', // needs review
  'block.media': 'මාධ්‍ය', // needs review
  'block.faq': 'ප්‍රශ්නය', // needs review
  'editor.moreOptions': 'තව විකල්ප', // needs review
  'editor.dragBlock': 'පිළිවෙල වෙනස් කරන්න', // needs review
  'auth.signIn': 'පිවිසෙන්න', // needs review
  'auth.organization': 'රජයේ තොරතුරු කේන්ද්‍රය',
  'auth.signingIn': 'පිවිසෙමින්', // needs review
  'auth.signOut': 'පිටවන්න', // needs review
  'auth.username': 'පරිශීලක නාමය', // needs review
  'auth.password': 'මුරපදය', // needs review
  'auth.showPassword': 'මුරපදය පෙන්වන්න', // needs review
  'auth.hidePassword': 'මුරපදය සඟවන්න', // needs review
  'auth.invalidCredentials': 'පරිශීලක නාමය හෝ මුරපදය වැරදිය', // needs review
  'auth.unavailable': 'පිවිසීම තාවකාලිකව ලබා ගත නොහැක. නැවත උත්සාහ කරන්න.',
  'auth.rateLimited': 'උත්සාහයන් වැඩිය. මිනිත්තු {count}කින් නැවත උත්සාහ කරන්න', // needs review
  'auth.rateLimitedOne': 'උත්සාහයන් වැඩිය. මිනිත්තු 1කින් නැවත උත්සාහ කරන්න', // needs review
  'auth.sessionExpired': 'සැසිය කල් ඉකුත් විය', // needs review
  'nav.trash': 'ඉවතලූ අයිතම', // needs review
  'editor.readinessIssues': 'ප්‍රකාශනයට පෙර නිවැරදි කළ යුතු කරුණු {count}', // needs review
  'confirm.moveToTrashBody': 'මෙම අයිතමය ඉවතලූ අයිතම වෙත ගෙන යනු ලැබේ.', // needs review
  'msg.movedToTrash': 'ඉවතලූ අයිතම වෙත ගෙන යන ලදී', // needs review
  'settings.staffTitle': 'කාර්ය මණ්ඩලය සහ භූමිකා', // needs review
  'settings.staffSubtitle': 'සංස්කාරකවරුන් එක් කරන්න හෝ භූමිකා වෙනස් කරන්න.', // needs review
  'settings.staffShort': 'කාර්ය මණ්ඩලය', // needs review
  'settings.addUser': 'පරිශීලකයෙකු එක් කරන්න', // needs review
  'settings.addUserTitle': 'නව කාර්ය මණ්ඩල සාමාජිකයෙකු එක් කරන්න', // needs review
  'settings.createUser': 'ගිණුම සාදන්න', // needs review
  'settings.loadingUsers': 'පරිශීලකයින් පූරණය වෙමින්…', // needs review
  'settings.noUsers': 'පරිශීලකයින් හමු නොවීය.', // needs review
  'settings.usersLoadFailed': 'පරිශීලකයින් පූරණය කළ නොහැකි විය', // needs review
  'settings.userCreated': 'පරිශීලක ගිණුම සාදන ලදී', // needs review
  'settings.userCreateFailed': 'ගිණුම සෑදීමට නොහැකි විය', // needs review
  'settings.userUpdated': 'පරිශීලක ගිණුම යාවත්කාලීන කරන ලදී', // needs review
  'settings.userUpdateFailed': 'ගිණුම යාවත්කාලීන කළ නොහැකි විය', // needs review
  'settings.disabled': 'අක්‍රීයයි', // needs review
  'settings.disableUser': 'අක්‍රීය කරන්න', // needs review
  'settings.enableUser': 'සක්‍රීය කරන්න', // needs review
  'settings.sendReset': 'මුරපදය යළි සකසන්න', // needs review
  'settings.resetSent': 'මුරපදය යළි සැකසීමේ විද්‍යුත් තැපෑල යවන ලදී', // needs review
  'settings.resetFailed': 'විද්‍යුත් තැපෑල යැවීමට නොහැකි විය', // needs review
  'settings.roleHelp': 'Author: මාර්ගෝපදේශ එක් කිරීම · Admin: අනුමත කිරීම සහ ප්‍රකාශනය · Super Admin: සම්පූර්ණ ප්‍රවේශය', // needs review
  'trash.subtitle': 'ඉවතලූ අයිතම නැවත ප්‍රතිස්ථාපනය හෝ ස්ථිරවම මැකීම කළ හැක.', // needs review
  'trash.loading': 'ඉවතලූ අයිතම පූරණය වෙමින්…', // needs review
  'trash.empty': 'ඉවතලූ අයිතම කිසිවක් නැත', // needs review
  'trash.restored': 'අයිතමය ප්‍රතිස්ථාපනය කරන ලදී', // needs review
  'trash.restoreFailed': 'ප්‍රතිස්ථාපනය කළ නොහැකි විය', // needs review
  'trash.permanentlyDeleted': 'ස්ථිරවම මකා දමන ලදී', // needs review
  'trash.deleteForever': 'ස්ථිරවම මකන්න', // needs review
  'trash.deleteForeverBody': 'මෙම අයිතමය ස්ථිරවම මකා දමනු ලබන අතර ආපසු හැරවිය නොහැක.', // needs review
  'trash.superAdminOnly': 'Super Admin හට පමණක් ප්‍රවේශ විය හැක.', // needs review
  'editor.aiTranslate': 'AI පරිවර්තනය', // needs review
  'editor.aiTranslating': 'පරිවර්තනය වෙමින්…', // needs review
  'editor.aiTranslateEmpty': 'පරිවර්තනය කිරීමට පෙර මෙම භාෂාවේ විස්තර එක් කරන්න.', // needs review
  'editor.aiTranslateComplete': 'පරිවර්තනය සම්පූර්ණයි', // needs review
  'editor.aiTranslateDone': '{first} සහ {second} වෙත පරිවර්තනය කරන ලදී. කෙටුම්පතක් ලෙස සුරකින ලදී.', // needs review
  'editor.aiTranslateFailed': 'AI පරිවර්තනය අසාර්ථක විය', // needs review
};

const ta: Record<TranslationKey, string> = {
  'app.name': 'Taprofind',
  'app.quickSearch': 'விரைவு தேடல்',
  'app.roleLabel': 'பங்கு',
  'app.skipToContent': 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',
  'app.openMenu': 'வழிசெலுத்தல் பட்டியைத் திறக்கவும்',
  'app.closeMenu': 'வழிசெலுத்தல் பட்டியை மூடவும்',
  'app.primaryNav': 'முதன்மை வழிசெலுத்தல்',
  'app.offlineBanner': 'இணைப்பு இல்லை. மாற்றங்களைச் சேமிக்க மீண்டும் இணைக்கவும்.',
  'nav.dashboard': 'முகப்பு',
  'app.pageNotFound': 'பக்கம் கிடைக்கவில்லை',
  'nav.guides': 'வழிகாட்டிகள்',
  'nav.contacts': 'தொடர்புகள்',
  'nav.agencies': 'திணைக்களங்கள்',
  'nav.documents': 'ஆவணங்கள்',
  'nav.sources': 'ஆதாரங்கள்',
  'nav.media': 'ஊடகம்',
  'nav.reviewQueue': 'மதிப்பாய்வு', // needs review
  'nav.reports': 'அறிக்கைகள்',
  'nav.settings': 'அமைப்புகள்',
  'actions.create': 'உருவாக்கு',
  'actions.edit': 'திருத்து',
  'actions.saveDraft': 'வரைவைச் சேமி',
  'actions.delete': 'நீக்கு',
  'actions.remove': 'அகற்று',
  'actions.archive': 'காப்பகப்படுத்து',
  'actions.restore': 'மீட்டமை',
  'actions.search': 'தேடு',
  'actions.retry': 'மீண்டும் முயலவும்',
  'search.failed': 'தேடல் தற்காலிகமாகக் கிடைக்கவில்லை.',
  'actions.filter': 'வடிகட்டு',
  'actions.clearFilters': 'வடிகட்டிகளை அழி',
  'actions.cancel': 'ரத்து செய்',
  'actions.close': 'மூடு',
  'actions.publishGuide': 'வெளியிடு', // needs review
  'actions.republish': 'மீண்டும் வெளியிடு',
  'actions.addImageLink': 'பட இணைப்பைச் சேர்',
  'fields.imageUrl': 'பட URL',
  'confirm.linkedRecord': 'நீக்குவதற்கு முன் இந்த உருப்படியை வழிகாட்டிகளிலிருந்து அகற்றவும்.',
  'actions.uploadImage': 'படத்தைப் பதிவேற்று',
  'actions.copy': 'நகலெடு',
  'actions.copied': 'நகலெடுக்கப்பட்டது',
  'actions.refresh': 'புதுப்பி',
  'actions.undo': 'செயல்தவிர்',
  'actions.stay': 'இங்கே இரு',
  'actions.leave': 'வெளியேறு',
  'actions.apply': 'பயன்படுத்து',
  'actions.createGuide': 'வழிகாட்டியை உருவாக்கு',
  'actions.browseGuides': 'வழிகாட்டிகளைப் பார்',
  'actions.openEditor': 'திருத்து', // needs review
  'actions.addContact': 'தொடர்பைச் சேர்',
  'actions.addAgency': 'திணைக்களத்தைச் சேர்',
  'actions.addDocument': 'ஆவணத்தைச் சேர்',
  'actions.addSource': 'ஆதாரத்தைச் சேர்',
  'actions.saveGuide': 'வழிகாட்டியைச் சேமி',
  'actions.saveContact': 'தொடர்பைச் சேமி',
  'actions.saveAgency': 'திணைக்களத்தைச் சேமி',
  'actions.saveDocument': 'ஆவணத்தைச் சேமி',
  'actions.saveSource': 'ஆதாரத்தைச் சேமி',
  'actions.saveChanges': 'மாற்றங்களைச் சேமி',
  'actions.createAndAttach': 'உருவாக்கி இணை',
  'actions.verifyToday': 'இன்று சரிபார்',
  'actions.submitGuide': 'சமர்ப்பிக்கவும்',
  'actions.addStepDetail': 'விவரம் சேர்',
  'actions.removeStepDetail': '{detail} நீக்கு',
  'actions.requestChanges': 'திருப்பு', // needs review
  'actions.approveGuide': 'ஒப்புதல்', // needs review
  'actions.addBlock': 'பகுதியைச் சேர்',
  'actions.addWarning': 'எச்சரிக்கையைச் சேர்',
  'actions.reloadDisk': 'மீளேற்று', // needs review
  'actions.overwriteDisk': 'மேலெழுது', // needs review
  'actions.dismiss': 'மூடு',
  'actions.viewAll': 'அனைத்தும்', // needs review
  'status.draft': 'வரைவு',
  'status.in_review': 'மதிப்பாய்வில்',
  'status.approved': 'அங்கீகரிக்கப்பட்டது',
  'status.published': 'வெளியிடப்பட்டது',
  'status.archived': 'காப்பகப்படுத்தப்பட்டது',
  'status.deprecated': 'காலாவதியானது',
  'status.active': 'செயலில்',
  'status.missing': 'இல்லை',
  'states.loadingGuides': 'வழிகாட்டிகள் ஏற்றப்படுகின்றன',
  'states.loadingDocuments': 'ஆவணங்கள் ஏற்றப்படுகின்றன',
  'states.loadingContacts': 'தொடர்புகள் ஏற்றப்படுகின்றன',
  'states.loadingAgencies': 'திணைக்களங்கள் ஏற்றப்படுகின்றன',
  'states.loadingSources': 'ஆதாரங்கள் ஏற்றப்படுகின்றன',
  'states.loadingMedia': 'ஊடகம் ஏற்றப்படுகிறது',
  'states.loadingReports': 'அறிக்கைகள் ஏற்றப்படுகின்றன',
  'states.loadingQueue': 'மதிப்பாய்வு வரிசை ஏற்றப்படுகிறது',
  'states.loadingGuide': 'வழிகாட்டி ஏற்றப்படுகிறது',
  'states.loadingSnapshot': 'பதிப்பு ஏற்றப்படுகிறது',
  'states.searching': 'தேடுகிறது',
  'states.saving': 'சேமிக்கிறது',
  'states.uploading': 'பதிவேற்றுகிறது',
  'states.creating': 'உருவாக்குகிறது',
  'states.restoring': 'மீட்டமைக்கிறது',
  'states.savedJustNow': 'சேமிக்கப்பட்டது',
  'states.savedAgoSec': '{count} வினாடி முன் சேமிக்கப்பட்டது',
  'states.savedAgoMin': '{count} நிமிடம் முன் சேமிக்கப்பட்டது',
  'states.unsavedAuto': 'மாற்றங்களைச் சேமிக்கிறது',
  'states.unsavedPublished': 'சேமிக்காத மாற்றம்', // needs review
  'states.upToDate': 'சேமிக்கப்பட்டது',
  'states.noResults': 'முடிவுகள் இல்லை',
  'states.noResultsFor': "'{query}' க்கான முடிவுகள் இல்லை",
  'fields.title': 'தலைப்பு',
  'fields.summary': 'சுருக்கம்',
  'fields.category': 'வகை',
  'fields.type': 'வகை',
  'fields.language': 'மொழி',
  'fields.owner': 'உரிமையாளர்',
  'fields.lastUpdated': 'கடைசியாகப் புதுப்பிக்கப்பட்டது',
  'fields.lastVerified': 'கடைசியாகச் சரிபார்க்கப்பட்டது',
  'fields.slug': 'URL பெயர்',
  'fields.source': 'ஆதாரம்',
  'fields.link': 'இணைப்பு',
  'fields.phone': 'தொலைபேசி',
  'fields.email': 'மின்னஞ்சல்',
  'fields.openingHours': 'திறந்திருக்கும் நேரம்',
  'fields.fee': 'கட்டணம்',
  'fields.duration': 'காலம்',
  'fields.durationMin': 'குறைந்தபட்சம்',
  'fields.durationMax': 'அதிகபட்சம் (விருப்பம்)',
  'fields.durationUnit': 'அலகு',
  'fields.savedDuration': 'சேமித்த காலம்: {duration}',
  'durationUnit.minutes': 'நிமிடங்கள்',
  'durationUnit.hours': 'மணிநேரம்',
  'durationUnit.days': 'நாட்கள்',
  'fields.serviceName': 'சேவை', // needs review
  'fields.variant': 'வகை',
  'fields.agency': 'திணைக்களம்',
  'fields.agencies': 'திணைக்களங்கள்',
  'fields.officialLink': 'அதிகாரப்பூர்வ இணைப்பு',
  'fields.officialSources': 'ஆதாரங்கள்', // needs review
  'fields.whereToGo': 'செல்ல வேண்டிய இடம்',
  'fields.howToGetGuide': 'தொடர்புடைய வழிகாட்டி (விருப்பம்)',
  'fields.action': 'செயல்',
  'fields.stepMethod': 'இந்தப் படியை முடிக்கும் முறை',
  'stepMethod.online': 'இணையத்தில்',
  'stepMethod.in_person': 'நேரில்',
  'stepMethod.app': 'கைபேசிச் செயலியில்',
  'stepMethod.phone': 'தொலைபேசி மூலம்',
  'stepMethod.post': 'தபால் மூலம்',
  'stepMethod.bank': 'வங்கி மூலம்',
  'stepMethod.third_party': 'மூன்றாம் தரப்பு மூலம்',
  'fields.eligibility': 'தகுதி', // needs review
  'fields.searchTerms': 'தேடல் சொற்கள்',
  'fields.commonMistakes': 'பொதுவான தவறுகள்',
  'fields.validFrom': 'செல்லுபடியாகும் தொடக்கம்',
  'fields.chargeType': 'கட்டண வகை',
  'fields.requirementLevel': 'தேவை நிலை',
  'fields.noteKey': 'குறிப்பு விசை (விருப்பம்)',
  'fields.altText': 'மாற்று உரை',
  'fields.decorativeImage': 'அலங்கார படம்', // needs review
  'fields.appearance': 'தோற்றம்',
  'fields.officerName': 'பெயர்', // needs review
  'fields.assignedRole': 'பங்கு', // needs review
  'fields.none': 'இல்லை',
  'fields.nameEn': 'பெயர் (ஆங்கிலம்)',
  'fields.nameSi': 'பெயர் (சிங்களம்)',
  'fields.nameTa': 'பெயர் (தமிழ்)',
  'fields.descEn': 'விளக்கம் (ஆங்கிலம்)',
  'fields.whereEn': 'செல்ல வேண்டிய இடம் (ஆங்கிலம்)',
  'fields.whereSi': 'செல்ல வேண்டிய இடம் (சிங்களம்)',
  'fields.whereTa': 'செல்ல வேண்டிய இடம் (தமிழ்)',
  'fields.labelEn': 'பெயர் (ஆங்கிலம்)',
  'fields.labelSi': 'பெயர் (சிங்களம்)',
  'fields.labelTa': 'பெயர் (தமிழ்)',
  'fields.addressEn': 'முகவரி (ஆங்கிலம்)',
  'fields.addressSi': 'முகவரி (சிங்களம்)',
  'fields.addressTa': 'முகவரி (தமிழ்)',
  'fields.latitude': 'அட்சரேகை (விருப்பம்)',
  'fields.mapsUrl': 'இட இணைப்பு (Google Maps)',
  'fields.longitude': 'தீர்க்கரேகை (விருப்பம்)',
  'fields.contactValue': 'தொலைபேசி அல்லது இணைப்பு', // needs review
  'confirm.deleteTitle': '{item} நீக்கவா?',
  'confirm.deleteBody': 'இதைத் திரும்பப் பெற முடியாது.',
  'confirm.deleteInUseBody': 'மீள முடியாது. {count} வழிகாட்டியிலிருந்து நீக்கப்படும்.', // needs review
  'confirm.archiveTitle': '{item} காப்பகப்படுத்தவா?',
  'confirm.archiveBody': 'இதைக் காப்பகத்திலிருந்து மீட்டெடுக்கலாம்.',
  'confirm.leaveTitle': 'சேமிக்காமல் வெளியேறவா?',
  'confirm.leaveBody': 'சேமிக்கப்படாத மாற்றங்கள் உள்ளன.',
  'empty.noGuides': 'இன்னும் வழிகாட்டிகள் இல்லை',
  'empty.noContacts': 'இன்னும் தொடர்புகள் இல்லை',
  'empty.noAgencies': 'இன்னும் திணைக்களங்கள் இல்லை',
  'empty.noDocuments': 'இன்னும் ஆவணங்கள் இல்லை',
  'empty.noSources': 'இன்னும் ஆதாரங்கள் இல்லை',
  'empty.noMedia': 'இன்னும் ஊடகம் இல்லை',
  'empty.noReports': 'இன்னும் செயல்பாடுகள் இல்லை',
  'empty.noReviewQueue': 'மதிப்பாய்வில் வழிகாட்டிகள் இல்லை',
  'empty.noMatches': 'பொருந்தும் பதிவுகள் இல்லை',
  'msg.guideCreated': 'வழிகாட்டி சேமிக்கப்பட்டது',
  'msg.guideSaved': 'வழிகாட்டி சேமிக்கப்பட்டது',
  'msg.guideArchived': 'வழிகாட்டி காப்பகப்படுத்தப்பட்டது',
  'msg.guideDeleted': 'வழிகாட்டி நீக்கப்பட்டது',
  'msg.guideApproved': 'வழிகாட்டி அங்கீகரிக்கப்பட்டது',
  'msg.guidePublished': 'வழிகாட்டி வெளியிடப்பட்டது',
  'msg.guideReturned': 'வரைவுக்குத் திருப்பப்பட்டது',
  'msg.guideSubmitted': 'வழிகாட்டி மதிப்பாய்வுப் பட்டியலில் சேர்க்கப்பட்டது',
  'msg.documentSaved': 'ஆவணம் சேமிக்கப்பட்டது',
  'msg.documentArchived': 'ஆவணம் காப்பகப்படுத்தப்பட்டது',
  'msg.documentRestored': 'ஆவணம் மீட்டெடுக்கப்பட்டது',
  'msg.documentDeleted': 'ஆவணம் நீக்கப்பட்டது',
  'msg.contactSaved': 'தொடர்பு சேமிக்கப்பட்டது',
  'msg.contactArchived': 'தொடர்பு காப்பகப்படுத்தப்பட்டது',
  'msg.contactRestored': 'தொடர்பு மீட்டெடுக்கப்பட்டது',
  'msg.contactDeleted': 'தொடர்பு நீக்கப்பட்டது',
  'msg.contactVerified': 'தொடர்பு சரிபார்க்கப்பட்டது',
  'msg.agencySaved': 'திணைக்களம் சேமிக்கப்பட்டது',
  'msg.agencyArchived': 'திணைக்களம் காப்பகப்படுத்தப்பட்டது',
  'msg.agencyRestored': 'திணைக்களம் மீட்டெடுக்கப்பட்டது',
  'msg.agencyDeleted': 'திணைக்களம் நீக்கப்பட்டது',
  'msg.sourceSaved': 'ஆதாரம் சேமிக்கப்பட்டது',
  'msg.sourceArchived': 'ஆதாரம் காப்பகப்படுத்தப்பட்டது',
  'msg.sourceRestored': 'ஆதாரம் மீட்டெடுக்கப்பட்டது',
  'msg.sourceDeleted': 'ஆதாரம் நீக்கப்பட்டது',
  'msg.imageUploaded': 'படம் பதிவேற்றப்பட்டது',
  'msg.imageDeleted': 'படம் நீக்கப்பட்டது',
  'msg.blockRemoved': 'பகுதி அகற்றப்பட்டது',
  'msg.sharedUpdated': 'பகிரப்பட்ட உருப்படி புதுப்பிக்கப்பட்டது',
  'msg.sharedAttached': 'சேமித்து இணைக்கப்பட்டது', // needs review
  'msg.reloadedDisk': 'சேமித்த வழிகாட்டி ஏற்றப்பட்டது',
  'msg.loadFailed': '{items} ஏற்ற முடியவில்லை. புதுப்பிக்கவும்.', // needs review
  'msg.saveFailed': '{item} சேமிக்க முடியவில்லை. தேவையானதைச் சரிபார்க்கவும்.', // needs review
  'msg.deleteFailed': '{item} நீக்க முடியவில்லை.', // needs review
  'msg.updateFailed': '{item} புதுப்பிக்க முடியவில்லை.', // needs review
  'msg.uploadFailed': 'பதிவேற்றம் தோல்வி. 5 MB க்குள் PNG, JPG அல்லது WebP பயன்படுத்தவும்.', // needs review
  'msg.workflowBlocked': 'செயல் தடுக்கப்பட்டது. அனுமதியைச் சரிபார்க்கவும்.', // needs review
  'msg.publishBlocked': 'வெளியிட முடியவில்லை',
  'msg.invalidAmount': 'கட்டணம் தவறானது. எண் அல்லது Free உள்ளிடவும்.', // needs review
  'msg.invalidDuration': 'காலம் தவறானது. 3–14 நாட்கள் போல் உள்ளிடவும்.', // needs review
  'msg.invalidStepDuration': 'பூச்சியம் அல்லது அதற்கு மேற்பட்ட குறைந்தபட்சத்தையும், அதற்குக் குறையாத அதிகபட்சத்தையும் உள்ளிடவும்.',
  'msg.titleRequired': 'தலைப்பு தேவை',
  'msg.slugAdjusted': 'Slug சரிசெய்யப்பட்டது', // needs review
  'dashboard.totalGuides': 'வழிகாட்டிகள்', // needs review
  'dashboard.publishedDraftSummary': 'வெளியிட்டவை {published} · வரைவு {drafts}', // needs review
  'dashboard.reviewQueue': 'மதிப்பாய்வு', // needs review
  'dashboard.openReviewQueue': 'திற', // needs review
  'dashboard.sharedRecords': 'பதிவுகள்', // needs review
  'dashboard.sharedSummary': 'திணைக்களம் {agencies} · தொடர்பு {contacts} · ஆவணம் {documents}', // needs review
  'dashboard.attentionNeeded': 'எச்சரிக்கை', // needs review
  'dashboard.viewReports': 'அறிக்கைகள்', // needs review
  'dashboard.recentGuides': 'சமீபத்திய', // needs review
  'dashboard.contentHealth': 'சரிபார்ப்பு', // needs review
  'dashboard.missingTranslations': 'மொழிபெயர்ப்பு இல்லை', // needs review
  'guides.filterPlaceholder': 'வழிகாட்டி தேடு', // needs review
  'guides.allStatuses': 'அனைத்து நிலைகள்',
  'guides.allCategories': 'அனைத்து வகைகள்',
  'guides.stepsCount': '{count} படிகள்',
  'contacts.filterPlaceholder': 'தொடர்பு தேடு', // needs review
  'contacts.allTypes': 'அனைத்து வகைகள்',
  'contacts.editTitle': 'தொடர்பைத் திருத்து',
  'contacts.createTitle': 'தொடர்பைச் சேர்',
  'contacts.possibleDuplicates': 'ஒத்த தொடர்புகள்', // needs review
  'contacts.coordinatesHint': 'வழிகாட்டல்களுக்கான விருப்ப GPS ஆயத்தொலைவுகள் (எ.கா: 6.9001, 79.9182).',
  'contacts.invalidCoordinates': 'செல்லுபடியாகும் அட்சரேகை (-90 முதல் 90) மற்றும் தீர்க்கரேகை (-180 முதல் 180) இரண்டையும் உள்ளிடவும் அல்லது இரண்டையும் காலியாக விடவும்.',
  'contacts.mapsUrlHint': 'Google Maps பகிர்வு இணைப்பை ஒட்டவும் (எ.கா: https://maps.app.goo.gl/...). குடிமக்கள் செயலியில் வழிகாட்டல்களுக்கு நேரடியாக பயன்படுத்தப்படும்.',
  'contacts.invalidMapsUrl': 'செல்லுபடியாகும் HTTPS Google Maps இணைப்பை உள்ளிடவும் (எ.கா: https://maps.app.goo.gl/...).',
  'contacts.openInMaps': 'வரைபடத்தில் திற',
  'contacts.allAgencies': 'அனைத்து திணைக்களங்கள்',
  'agencies.filterPlaceholder': 'திணைக்களம் தேடு', // needs review
  'agencies.editTitle': 'திணைக்களத்தைத் திருத்து',
  'agencies.createTitle': 'திணைக்களத்தைச் சேர்',
  'agencies.linkedContacts': 'இணைக்கப்பட்ட தொடர்புகள் ({count})',
  'agencies.noLinkedContacts': 'இணைக்கப்பட்ட தொடர்புகள் இன்னும் இல்லை',
  'agencies.manageContacts': 'தொடர்புகளை நிர்வகி',
  'documents.filterPlaceholder': 'ஆவணம் தேடு', // needs review
  'documents.editTitle': 'ஆவணத்தைத் திருத்து',
  'documents.createTitle': 'ஆவணத்தைச் சேர்',
  'sources.filterPlaceholder': 'ஆதாரம் தேடு', // needs review
  'sources.editTitle': 'ஆதாரத்தைத் திருத்து',
  'sources.createTitle': 'ஆதாரத்தைச் சேர்',
  'media.noImage': 'படம் இல்லை',
  'reports.searchPlaceholder': 'அறிக்கை தேடு', // needs review
  'reports.allTypes': 'அனைத்தும்',
  'reports.colItem': 'உருப்படி',
  'reports.colType': 'வகை',
  'reports.colAction': 'செயல்',
  'reports.colOwner': 'உரிமையாளர்',
  'reports.colDate': 'தேதி',
  'review.selfApprovalNote': 'மற்றொரு மதிப்பாய்வாளர் ஒப்புதல் அளிக்க வேண்டும்.', // needs review
  'settings.accountTitle': 'கணக்கு',
  'settings.readOnly': 'படிக்க மட்டும்',
  'settings.systemThemeTitle': 'தீம்', // needs review
  'settings.themeLight': 'வெளிச்சம்', // needs review
  'settings.themeDark': 'இருள்', // needs review
  'search.placeholder': 'தேடு', // needs review
  'search.sectionGuides': 'வழிகாட்டிகள் ({count})',
  'search.sectionContacts': 'தொடர்புகள் ({count})',
  'search.sectionAgencies': 'திணைக்களங்கள் ({count})',
  'search.sectionDocuments': 'ஆவணங்கள் ({count})',
  'search.sectionSources': 'ஆதாரங்கள் ({count})',
  'usage.badge': '{count} வழிகாட்டிகளில் உள்ளது',
  'usage.badgeSingle': '1 வழிகாட்டியில் உள்ளது',
  'usage.badgeShort': '{count} இல் உள்ளது',
  'usage.modalTitle': '{item} பயன்படுத்தும் வழிகாட்டிகள்',
  'usage.empty': 'எந்த வழிகாட்டியிலும் இல்லை',
  'newGuide.title': 'வழிகாட்டியை உருவாக்கு',
  'newGuide.titlePlaceholder': 'TIN பதிவு', // needs review
  'newGuide.servicePlaceholder': 'வரி எண்', // needs review
  'newGuide.chooseTemplate': 'வார்ப்புரு',
  'newGuide.blankTitle': 'வெற்று வழிகாட்டி',
  'editor.untitled': 'தலைப்பற்ற வழிகாட்டி',
  'editor.basicsTitle': 'விவரம்', // needs review
  'editor.languageStatus': 'நிலை', // needs review
  'editor.guideStatus': 'வழிகாட்டி நிலை',
  'editor.contentBlocks': 'தொகுதிகள் ({count})', // needs review
  'editor.slugLockedHint': 'வெளியிட்ட பின் பூட்டப்பட்டது', // needs review
  'editor.slugAutoHint': 'தலைப்பிலிருந்து தானாக', // needs review
  'editor.conflictTitle': 'திருத்த முரண்பாடு', // needs review
  'editor.conflictBody': 'மற்றொரு திருத்தம் {time} மணிக்குச் சேமிக்கப்பட்டது. மீளேற்றவும் அல்லது மேலெழுதவும்.',
  'editor.selfApprovalBanner': 'மற்றொரு மதிப்பாய்வாளர் ஒப்புதல் அளிக்க வேண்டும்.', // needs review
  'editor.enFallbackLabel': 'EN fallback',
  'editor.calloutStyle': 'குறிப்பு வகை',
  'editor.calloutWarning': 'எச்சரிக்கை',
  'editor.calloutTip': 'உதவிக்குறிப்பு',
  'editor.calloutInfo': 'தகவல்',
  'editor.calloutHeading': 'தலைப்பு',
  'editor.calloutMessage': 'செய்தி',
  'editor.question': 'கேள்வி',
  'editor.answer': 'பதில்',
  'editor.stepHeading': 'படி {order} தலைப்பு',
  'editor.stepInstructions': 'வழிமுறைகள்',
  'editor.stepWarnings': 'படி எச்சரிக்கைகள்',
  'editor.stepImages': 'படி படங்கள்',
  'editor.feeNote': 'கட்டணக் குறிப்பு',
  'editor.pickerPlaceholder': 'தேடு', // needs review
  'editor.createNewKind': 'புதிய {kind} உருவாக்கு',
  'editor.duplicateCheck': 'ஒத்த பதிவுகள்', // needs review
  'editor.perLineHint': 'வரிக்கு ஒன்று',
  'editor.commaHint': 'காற்புள்ளியால் பிரிக்கவும்',
  'editor.formattingToolbar': 'வடிவமைப்பு விருப்பங்கள்',
  'editor.bold': 'தடித்த',
  'editor.italic': 'சாய்ந்த',
  'editor.bulletList': 'புள்ளி பட்டியல்',
  'editor.numberedList': 'எண் பட்டியல்',
  'editor.addLink': 'இணைப்பு சேர்', // needs review
  'editor.removeLink': 'இணைப்பை அகற்று',
  'editor.infoCallout': 'தகவல்',
  'editor.richPlaceholder': 'வழிமுறை', // needs review
  'preview.viewport': 'முன்னோட்ட அளவு',
  'preview.phone': 'தொலைபேசி',
  'preview.desktop': 'கணினி',
  'preview.theme': 'முன்னோட்ட தீம்',
  'preview.light': 'ஒளி',
  'preview.dark': 'இருள்',
  'preview.language': 'முன்னோட்ட மொழி',
  'preview.guide': 'வழிகாட்டி முன்னோட்டம்',
  'citizen.guideLabel': 'வழிகாட்டி',
  'citizen.stepLabel': 'படி',
  'citizen.saveGuide': 'சேமிக்கவும்',
  'citizen.saved': 'சேமிக்கப்பட்டது',
  'citizen.share': 'பகிர்',
  'citizen.openOfficialSite': 'அதிகாரப்பூர்வ தளத்தைத் திறக்கவும்',
  'citizen.officialConfirmed': 'அதிகாரப்பூர்வ உறுதிப்படுத்தல்',
  'citizen.needsReview': 'மதிப்பாய்வு தேவை',
  'citizen.unverifiedSource': 'சரிபார்க்கப்படாத மூலம்',
  'citizen.confirmOfficialNotice':
    'விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ மூலத்துடன் இந்த விவரங்களை உறுதிப்படுத்தவும்.',
  'citizen.verified': 'சரிபார்க்கப்பட்டது',
  'citizen.expectedOutcome': 'உங்களுக்குக் கிடைப்பது',
  'citizen.reportIssue': 'காலாவதியான தகவலைப் புகாரளிக்கவும்',
  'citizen.refresh': 'புதுப்பிக்கவும்',
  'citizen.infoOnlyNotice':
    'தகவல் வழிகாட்டி மட்டுமே. அதிகாரப்பூர்வ நிறுவனத்துடன் கட்டணங்களை உறுதிப்படுத்தவும்.',
  'citizen.estCost': 'கட்டணங்கள்',
  'citizen.estTime': 'செயலாக்க நேரம்',
  'citizen.whoCanApply': 'யார் விண்ணப்பிக்கலாம்',
  'citizen.requiredDocs': 'தேவையான ஆவணங்கள்',
  'citizen.whereToGo': 'செல்ல வேண்டிய இடம்',
  'citizen.stepsTitle': 'படிகள்',
  'citizen.officialLink': 'அதிகாரப்பூர்வ இணைப்பு',
  'citizen.feesTitle': 'கட்டணங்கள்',
  'citizen.contactsTitle': 'தொடர்பு',
  'citizen.faqTitle': 'பொதுவான கேள்விகள்',
  'citizen.relatedTitle': 'தொடர்புடைய வழிகாட்டிகள்',
  'citizen.sourcesTitle': 'ஆதாரங்கள்',
  'citizen.callNow': 'அழை',
  'citizen.free': 'இலவசம்',
  'citizen.enFallback': 'EN fallback',
  'citizen.varies': 'மாறுபடும்',
  'citizen.summaryPlaceholder': 'வழிகாட்டிச் சுருக்கம் இங்கே தோன்றும்',
  'template.apply': 'விண்ணப்பம்', // needs review
  'template.renew': 'புதுப்பித்தல்', // needs review
  'template.replace': 'மாற்று', // needs review
  'template.install': 'செயலி நிறுவு', // needs review
  'template.pay': 'கட்டணம் செலுத்து', // needs review
  'block.step': 'படி', // needs review
  'block.document': 'ஆவணம்', // needs review
  'block.fee': 'கட்டணம்', // needs review
  'block.callout': 'எச்சரிக்கை', // needs review
  'block.contact': 'தொடர்பு', // needs review
  'block.media': 'ஊடகம்', // needs review
  'block.faq': 'கேள்வி', // needs review
  'editor.moreOptions': 'மேலும் விருப்பங்கள்', // needs review
  'editor.dragBlock': 'வரிசை மாற்று', // needs review
  'auth.signIn': 'உள்நுழைக', // needs review
  'auth.organization': 'அரசாங்க தகவல் மையம்',
  'auth.signingIn': 'உள்நுழைகிறது', // needs review
  'auth.signOut': 'வெளியேறு', // needs review
  'auth.username': 'பயனர்பெயர்', // needs review
  'auth.password': 'கடவுச்சொல்', // needs review
  'auth.showPassword': 'கடவுச்சொல்லைக் காட்டு', // needs review
  'auth.hidePassword': 'கடவுச்சொல்லை மறை', // needs review
  'auth.invalidCredentials': 'தவறான பயனர்பெயர் அல்லது கடவுச்சொல்', // needs review
  'auth.unavailable': 'உள்நுழைவு தற்காலிகமாகக் கிடைக்கவில்லை. மீண்டும் முயலவும்.',
  'auth.rateLimited': 'அதிக முயற்சிகள். {count} நிமிடங்களில் மீண்டும் முயலவும்', // needs review
  'auth.rateLimitedOne': 'அதிக முயற்சிகள். 1 நிமிடத்தில் மீண்டும் முயலவும்', // needs review
  'auth.sessionExpired': 'அமர்வு காலாவதியானது', // needs review
  'nav.trash': 'குப்பை', // needs review
  'editor.readinessIssues': 'வெளியிடுவதற்கு முன் சரிசெய்ய வேண்டியவை: {count}', // needs review
  'confirm.moveToTrashBody': 'இந்த உருப்படி குப்பைக்கு நகர்த்தப்படும்.', // needs review
  'msg.movedToTrash': 'குப்பைக்கு நகர்த்தப்பட்டது', // needs review
  'settings.staffTitle': 'பணியாளர்கள் & பங்குகள்', // needs review
  'settings.staffSubtitle': 'பணியாளர்களைச் சேர்க்கவும் அல்லது பங்குகளை மாற்றவும்.', // needs review
  'settings.staffShort': 'பணியாளர்கள்', // needs review
  'settings.addUser': 'பயனரைச் சேர்', // needs review
  'settings.addUserTitle': 'புதிய பணியாளரைச் சேர்', // needs review
  'settings.createUser': 'கணக்கை உருவாக்கு', // needs review
  'settings.loadingUsers': 'பயனர்கள் ஏற்றப்படுகின்றன…', // needs review
  'settings.noUsers': 'பயனர்கள் இல்லை.', // needs review
  'settings.usersLoadFailed': 'பயனர்களை ஏற்ற முடியவில்லை', // needs review
  'settings.userCreated': 'பயனர் கணக்கு உருவாக்கப்பட்டது', // needs review
  'settings.userCreateFailed': 'கணக்கை உருவாக்க முடியவில்லை', // needs review
  'settings.userUpdated': 'பயனர் கணக்கு புதுப்பிக்கப்பட்டது', // needs review
  'settings.userUpdateFailed': 'கணக்கை புதுப்பிக்க முடியவில்லை', // needs review
  'settings.disabled': 'முடக்கப்பட்டது', // needs review
  'settings.disableUser': 'முடக்கு', // needs review
  'settings.enableUser': 'செயல்படுத்து', // needs review
  'settings.sendReset': 'கடவுச்சொல் மீட்டமை', // needs review
  'settings.resetSent': 'மீட்டமைப்பு மின்னஞ்சல் அனுப்பப்பட்டது', // needs review
  'settings.resetFailed': 'மின்னஞ்சல் அனுப்ப முடியவில்லை', // needs review
  'settings.roleHelp': 'Author: வழிகாட்டிகள் சேர்க்க · Admin: ஒப்புதல் & வெளியீடு · Super Admin: முழு அணுகல்', // needs review
  'trash.subtitle': 'நீக்கப்பட்ட உருப்படிகளை மீட்டமைக்கலாம் அல்லது நிரந்தரமாக நீக்கலாம்.', // needs review
  'trash.loading': 'குப்பை ஏற்றப்படுகிறது…', // needs review
  'trash.empty': 'குப்பை காலியாக உள்ளது', // needs review
  'trash.restored': 'உருப்படி மீட்டமைக்கப்பட்டது', // needs review
  'trash.restoreFailed': 'மீட்டமைக்க முடியவில்லை', // needs review
  'trash.permanentlyDeleted': 'நிரந்தரமாக நீக்கப்பட்டது', // needs review
  'trash.deleteForever': 'நிரந்தரமாக நீக்கு', // needs review
  'trash.deleteForeverBody': 'இது நிரந்தரமாக நீக்கப்படும், மீட்டமைக்க முடியாது.', // needs review
  'trash.superAdminOnly': 'Super Admin மட்டுமே அணுக முடியும்.', // needs review
  'editor.aiTranslate': 'AI மொழிபெயர்ப்பு', // needs review
  'editor.aiTranslating': 'மொழிபெயர்க்கிறது…', // needs review
  'editor.aiTranslateEmpty': 'மொழிபெயர்ப்பதற்கு முன் இந்த மொழியில் உள்ளடக்கத்தைச் சேர்க்கவும்.', // needs review
  'editor.aiTranslateComplete': 'மொழிபெயர்ப்பு முடிந்தது', // needs review
  'editor.aiTranslateDone': '{first} & {second} மொழிகளுக்கு மொழிபெயர்க்கப்பட்டது. வரைவாக சேமிக்கப்பட்டது.', // needs review
  'editor.aiTranslateFailed': 'AI மொழிபெயர்ப்பு தோல்வியடைந்தது', // needs review
};

export const UI_TRANSLATIONS: Record<UiLang, Record<TranslationKey, string>> = {
  en,
  si,
  ta,
};

export function translate(
  lang: UiLang,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const dict = UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.en;
  let text = dict[key] ?? UI_TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats an ISO date or timestamp strictly as "2 Dec 2026".
 */
export function formatStandardDate(isoOrDate: string): string {
  if (!isoOrDate) return '';
  const datePart = isoOrDate.slice(0, 10);
  const m = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const year = Number(m[1]);
    const monthIdx = Number(m[2]) - 1;
    const day = Number(m[3]);
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${MONTHS[monthIdx]} ${year}`;
    }
  }
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return `${parsed.getDate()} ${MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

/**
 * Formats an ISO timestamp strictly with "2 Dec 2026, 13:20" (24-hour clock).
 */
export function formatStandardDateTime(iso: string): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const dateStr = `${parsed.getDate()} ${MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${dateStr}, ${hh}:${mm}`;
}
