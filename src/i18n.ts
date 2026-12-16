import type { RainLevelKey } from './types';

export type Language = 'en' | 'rw';

export interface Translations {
  appTitle: string;
  metaDescription: string;
  account: {
    title: string;
    description: string;
    signInButton: string;
    signingIn: string;
    loading: string;
    loadingData: string;
    signInError: string;
    unauthorizedDomain: string;
    popupBlocked: string;
    syncError: string;
    retry: string;
    signOut: string;
    signedInAs: string;
    contactRequired: string;
    invalidPhone: string;
  };
  nav: {
    intro: string;
    map: string;
    mapShort: string;
    add: string;
    addShort: string;
    guide: string;
    guideShort: string;
    history: string;
    historyShort: string;
    advice: string;
    adviceShort: string;
    python: string;
    pythonShort: string;
    download: string;
    downloadShort: string;
    settings: string;
  };
  downloadPage: {
    title: string;
    intro: string;
    installButton: string;
    installed: string;
    installInstructionsTitle: string;
    androidInstructions: string;
    iosInstructions: string;
    desktopInstructions: string;
    shareButton: string;
    copied: string;
    shareFallback: string;
    qrTitle: string;
    offlineTitle: string;
    offlineDescription: string;
  };
  intro: {
    eyebrow: string;
    title: string;
    subtitle: string;
    platformStatement: string;
    tagline: string;
    mapTitle: string;
    mapDescription: string;
    readingTitle: string;
    readingDescription: string;
    adviceTitle: string;
    adviceDescription: string;
    historyTitle: string;
    historyDescription: string;
    howTitle: string;
    steps: Array<{ title: string; description: string }>;
    mapAction: string;
    accountAction: string;
  };
  theme: {
    standard: string;
    sunlight: string;
    dark: string;
    modeLabel: string;
  };
  common: {
    floatingAdd: string;
    addReading: string;
    viewHistory: string;
    viewOnMap: string;
    seeMyAdvice: string;
    loading: string;
    retry: string;
    close: string;
    cancel: string;
    enlarge: string;
    noReadingsEmpty: string;
    mmUnit: string;
    readingsSaved: string;
    cropLabel: string;
    lastUpdatedLabel: string;
    deleteReading: string;
    privacyNote: string;
    provinceLabel: string;
    districtLabel: string;
    primaryNavigation: string;
    mobileNavigation: string;
    language: string;
    removePhoto: string;
    dateRange: string;
    chartStyle: string;
  };
  rainLevels: Record<RainLevelKey, { label: string; description: string }>;
  map: {
    title: string;
    subtitle: string;
    latestSwitch: string;
    sevenDaySwitch: string;
    resetView: string;
    centerMyArea: string;
    legendLatest: string;
    legendSevenDay: string;
    statMyReadings: string;
    statMyReadingsSub: string;
    statThisWeek: string;
    statThisWeekSub: string;
    statThisMonth: string;
    statThisMonthSub: string;
    statHeaviest: string;
    statHeaviestSub: string;
    selectedReading: string;
    myReadingsHeading: string;
    tapPinHint: string;
    latestPhoto: string;
    emptyMapTitle: string;
    emptyMapDesc: string;
    communityTitle: string;
    communityHint: string;
    communityPhone: string;
    communityEmail: string;
    communityLoading: string;
    communityEmpty: string;
    communityErrorPrefix: string;
    communityLoadError: string;
    communityRemove: string;
    communityRemoveConfirm: string;
    communityRemoveError: string;
    quotaReached: string;
    quotaHelp: string;
    googleMapsLoadTitle: string;
    googleMapsLoadDescription: string;
    offlineBanner: string;
    saveOfflineArea: string;
    savingOfflineArea: string;
    offlineAreaPreparing: string;
    offlineAreaSaved: string;
    offlineAreaAssets: string;
    offlineAreaFailedAssets: string;
    offlineAreaTooLarge: string;
    offlineAreaCacheLimit: string;
    offlineAreaCancelled: string;
    offlineAreaError: string;
    cancelOfflineSave: string;
  };
  add: {
    title: string;
    subtitle: string;
    chooseProvince: string;
    chooseDistrict: string;
    locationLabel: string;
    locationPlaceholder: string;
    locationHint: string;
    gpsLocationButton: string;
    gpsLocating: string;
    gpsLocationReady: string;
    errGeolocationUnsupported: string;
    errGeolocationDenied: string;
    errGeolocationUnavailable: string;
    errGeolocationTimeout: string;
    privacyChoiceLabel: string;
    keepPrivateLabel: string;
    shareReadingLabel: string;
    sharePrivacyHint: string;
    shareSignInButton: string;
    shareSignedIn: string;
    shareSignInRequired: string;
    savedPrivateBannerTitle: string;
    savedSharedBannerTitle: string;
    shareFailurePrefix: string;
    rainfallLabel: string;
    dateLabel: string;
    timeLabel: string;
    photoLabel: string;
    photoHint: string;
    photoDropPrompt: string;
    photoTypes: string;
    photoAttached: string;
    photoReady: string;
    cropLabel: string;
    cropPlaceholder: string;
    noteLabel: string;
    notePlaceholder: string;
    saveButton: string;
    savingButton: string;
    savedBannerTitle: string;
    savedAtPrefix: string;
    savedApproximateLocation: string;
    myRecentReadings: string;
    fullHistory: string;
    tipsTitle: string;
    tip1: string;
    tip2: string;
    tip3: string;
    errChooseProvince: string;
    errChooseDistrict: string;
    errInvalidRain: string;
    errMissingDateTime: string;
    errMapsNotReady: string;
    errAddressNotFound: string;
    errGeocodeFailed: string;
    errPhotoProcess: string;
    errSignIn: string;
    errSave: string;
    errShare: string;
  };
  guide: {
    title: string;
    subtitle: string;
    practiceHeading: string;
    practiceHint: string;
    readingPrefix: string;
    sliderLabel: string;
    useValueButton: string;
    svgLabels: {
      funnel: string;
      waterLevel: string;
      scale: string;
      zeroMark: string;
    };
    howToReadHeading: string;
    readSteps: Array<{ title: string; detail: string }>;
    howToMakeHeading: string;
    materialsHeading: string;
    materials: string[];
    makeStepsHeading: string;
    makeSteps: string[];
    sameBottleNote: string;
    photoTipsHeading: string;
    goodPhotoTitle: string;
    goodPhotoTips: string[];
    badPhotoTitle: string;
    badPhotoTips: string[];
  };
  history: {
    title: string;
    subtitle: string;
    filterAllDistricts: string;
    range7d: string;
    range14d: string;
    rangeAll: string;
    bars: string;
    line: string;
    latestReading: string;
    totalRain: string;
    rainyDays: string;
    peakRain: string;
    logbookHeading: string;
    addReadingButton: string;
    colDate: string;
    colLocation: string;
    colRain: string;
    colLevel: string;
    colCrop: string;
    colNotes: string;
    colPhoto: string;
    colAction: string;
    viewPhoto: string;
    noPhoto: string;
    emptyTitle: string;
    logFirstReading: string;
  };
  advice: {
    title: string;
    subtitle: string;
    locationBannerLabel: string;
    currentSeasonLabel: string;
    simplifyButton: string;
    simplifyingButton: string;
    simplifiedBadge: string;
    resetWordingButton: string;
    section1Title: string;
    section1Subtitle: string;
    bestWindowLabel: string;
    yourCropNoteTitle: string;
    section2Title: string;
    myMonthTotalLabel: string;
    provinceTypicalLabel: string;
    noComparisonData: string;
    section3Title: string;
    section3ActionsHeading: string;
    section4Title: string;
    nextTwoWeeksHeading: string;
    nextSeasonHeading: string;
    disclaimer: string;
    quickToolsHeading: string;
    phraseError: string;
  };
  pages: Record<
    | 'intro'
    | 'map'
    | 'add'
    | 'guide'
    | 'history'
    | 'advice'
    | 'water'
    | 'diary'
    | 'impact'
    | 'python'
    | 'download'
    | 'settings',
    string
  >;
  diary: {
    title: string;
    subtitle: string;
    addHeading: string;
    typeLabel: string;
    types: {
      planting: string;
      harvest: string;
      observation: string;
    };
    notesPlaceholder: string;
    saveButton: string;
    entriesHeading: string;
    emptyText: string;
    errCropRequired: string;
    errDateRequired: string;
  };
  water: {
    title: string;
    subtitle: string;
    calculatorTitle: string;
    calculatorSubtitle: string;
    roofAreaLabel: string;
    monthRainLabel: string;
    estimatedHarvestLabel: string;
    jerrycansLabel: string;
    tipsHeading: string;
    tips: string[];
    formulaNote: string;
  };
  impact: {
    title: string;
    subtitle: string;
    daysLoggedLabel: string;
    totalRecordedLabel: string;
    diaryEntriesLabel: string;
    photosLoggedLabel: string;
    alertsHeading: string;
    milestoneTitle: string;
    milestoneReady: string;
    milestoneStart: string;
  };
  imvuraAi: {
    title: string;
    subtitle: string;
    openButton: string;
    clearChat: string;
    welcomeMessage: string;
    suggestions: [string, string, string, string, string];
    inputPlaceholder: string;
    send: string;
    micStart: string;
    micStop: string;
    micUnsupported: string;
    typing: string;
    offlineError: string;
    openPagePrefix: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    phoneNumberLabel: string;
    phoneNumberHint: string;
    shareEmailLabel: string;
    contactConsentLabel: string;
    contactPublicWarning: string;
    saveProfile: string;
    profileSaved: string;
    appearanceSection: string;
    languageLabel: string;
    dangerSection: string;
    dangerDescription: string;
    deleteAllButton: string;
    confirmDeleteTitle: string;
    confirmDeleteBody: string;
    confirmDeleteAction: string;
    deletedConfirmation: string;
    installSection: string;
    installDescription: string;
    installButton: string;
    installInstructions: string;
    installedLabel: string;
    installError: string;
    offlineMapsSection: string;
    offlineMapUsage: string;
    clearOfflineMaps: string;
    confirmClearOfflineMaps: string;
    confirmClearOfflineMapsButton: string;
    offlineMapsCleared: string;
    offlineMapClearError: string;
  };
  python: {
    title: string;
    subtitle: string;
    copyLabel: string;
    copiedLabel: string;
    fileListLabel: string;
    fileSummaries: {
      app: string;
      database: string;
      requirements: string;
    };
    explanations: Array<{ step: string; body: string }>;
  };
  drive: {
    title: string;
    subtitle: string;
    signInHint: string;
    signInButton: string;
    signingIn: string;
    signedInAs: string;
    signOutButton: string;
    backupButton: string;
    backingUp: string;
    exportCsvButton: string;
    exportingCsv: string;
    refreshButton: string;
    filesHeading: string;
    noFilesYet: string;
    restoreButton: string;
    restoring: string;
    openInDrive: string;
    deleteFileButton: string;
    backupCreatedMsg: string;
    backupUpdatedMsg: string;
    csvExportedMsg: string;
    restoredMsg: string;
    deletedMsg: string;
    confirmOverwriteTitle: string;
    confirmOverwriteBody: string;
    confirmOverwriteAction: string;
    confirmRestoreTitle: string;
    confirmRestoreBody: string;
    confirmRestoreAction: string;
    confirmDeleteTitle: string;
    confirmDeleteBody: string;
    confirmDeleteAction: string;
    authError: string;
    signInError: string;
    loadError: string;
    backupError: string;
    csvError: string;
    actionError: string;
  };
  footer: {
    tagline: string;
    storageNote: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTitle: 'Hyperlocal Rain Map',
    metaDescription:
      'Community rainfall monitoring map, gauge logbook, and historical chart for farmers across Rwanda.',
    account: {
      title: 'Sign in to save your data',
      description:
        'Use your Google account to securely save your readings, farm profile, diary, and Imvura AI chat across devices.',
      signInButton: 'Continue with Google',
      signingIn: 'Connecting to Google…',
      loading: 'Checking your account…',
      loadingData: 'Loading and securing your cloud data…',
      signInError: 'Google sign-in failed. Please try again.',
      unauthorizedDomain:
        'This website is not authorized for sign-in. Ask the app administrator to add this domain in Firebase Authentication settings.',
      popupBlocked:
        'Your browser blocked Google sign-in. Allow pop-ups for this site and try again.',
      syncError: 'Your data could not sync to your Google account.',
      retry: 'Retry sync',
      signOut: 'Sign out',
      signedInAs: 'Signed in as',
      contactRequired:
        'Add a valid phone number and agree to public contact sharing in Settings before saving a public reading.',
      invalidPhone: 'Enter a valid phone number with 7 to 15 digits.',
    },
    nav: {
      intro: 'Welcome',
      map: 'Map',
      mapShort: 'Map',
      add: 'Add Reading',
      addShort: 'Add',
      guide: 'Rain Gauge Guide',
      guideShort: 'Gauge',
      history: 'History',
      historyShort: 'History',
      advice: 'My Advice',
      adviceShort: 'Advice',
      python: 'Python Code',
      pythonShort: 'Code',
      download: 'Download app',
      downloadShort: 'Get app',
      settings: 'Settings',
    },
    downloadPage: {
      title: 'Get the Rain Map app',
      intro:
        'Install the app on your device for quick access to your rainfall map and farm tools.',
      installButton: 'Install app',
      installed: 'The app is installed on this device.',
      installInstructionsTitle: 'Install from your browser',
      androidInstructions:
        'Android: Open this page in Chrome, tap the menu, then choose “Install app” or “Add to Home screen”.',
      iosInstructions:
        'iPhone or iPad: Open this page in Safari, tap Share, then choose “Add to Home Screen”.',
      desktopInstructions:
        'Computer: Use the install icon in your browser’s address bar or choose “Install app” from its menu.',
      shareButton: 'Share app',
      copied: 'App link copied.',
      shareFallback: 'Copy or share this link to open the app on another device.',
      qrTitle: 'Scan to open the app on another device',
      offlineTitle: 'Use it offline',
      offlineDescription:
        'After visiting while online, the app shell and saved map areas are available offline. Live maps and sharing require internet.',
    },
    intro: {
      eyebrow: 'A practical rain companion for Rwanda',
      title: 'Make every drop count.',
      subtitle:
        'See rainfall around you, keep a record of what falls on your farm, and use your own observations to plan what comes next.',
      platformStatement:
        'Transforming rainfall data into smarter agricultural decisions. Our platform helps farmers track rainfall, make informed planting and harvesting decisions, while enabling investors to identify regions with promising agricultural potential.',
      tagline: 'Turning Rainfall Data into Agricultural Opportunities. 🌱',
      mapTitle: 'Explore the rain map',
      mapDescription:
        'See recent rainfall readings from across Rwanda and get a clearer picture of local conditions.',
      readingTitle: 'Record rain on your farm',
      readingDescription:
        'Add a rainfall measurement, location, crop, and notes to build a useful picture over time.',
      adviceTitle: 'Plan with local guidance',
      adviceDescription:
        'Use your readings and farm details to explore seasonal rain summaries and practical crop guidance.',
      historyTitle: 'Keep your farm story',
      historyDescription:
        'Review your rainfall history and keep useful notes about planting, harvests, and observations.',
      howTitle: 'A simple way to get started',
      steps: [
        {
          title: 'Check your area',
          description: 'Open the map to see rainfall readings nearby.',
        },
        {
          title: 'Add what you measure',
          description: 'Record rain from your gauge whenever you take a measurement.',
        },
        {
          title: 'Learn and plan',
          description: 'Use your history and advice to inform your next farm decisions.',
        },
      ],
      mapAction: 'Explore the rain map',
      accountAction: 'Sign in or sign up with Google',
    },
    theme: {
      standard: 'Standard',
      sunlight: 'Sunlight',
      dark: 'Dark',
      modeLabel: 'Display mode',
    },
    common: {
      floatingAdd: '+ Add Reading',
      addReading: 'Add Reading',
      viewHistory: 'View History',
      viewOnMap: 'View on Map',
      seeMyAdvice: 'See my advice',
      loading: 'Loading your readings...',
      retry: 'Try again',
      close: 'Close',
      cancel: 'Cancel',
      enlarge: 'Enlarge',
      noReadingsEmpty: 'No readings yet. Tap + to add your first reading.',
      mmUnit: 'mm',
      readingsSaved: 'readings saved',
      cropLabel: 'Crop',
      lastUpdatedLabel: 'Recorded at',
      deleteReading: 'Delete reading',
      privacyNote:
        'Your profile stays private. Rain readings are public with your phone number after you consent.',
      provinceLabel: 'Province',
      districtLabel: 'District',
      primaryNavigation: 'Primary navigation',
      mobileNavigation: 'Mobile bottom navigation',
      language: 'Language',
      removePhoto: 'Remove uploaded photo',
      dateRange: 'Date range',
      chartStyle: 'Chart style',
    },
    rainLevels: {
      dry: { label: 'Dry', description: 'No rain (0 mm)' },
      light: { label: 'Light', description: 'Light shower (0.1 to 5 mm)' },
      moderate: { label: 'Moderate', description: 'Steady crop rain (5 to 25 mm)' },
      heavy: { label: 'Heavy', description: 'Heavy rainfall (25 to 50 mm)' },
      very_heavy: { label: 'Very heavy', description: 'Very heavy storm (over 50 mm)' },
    },
    map: {
      title: 'My Rain Map',
      subtitle:
        'Explore your private account data alongside public community rainfall readings.',
      latestSwitch: 'Latest Reading',
      sevenDaySwitch: '7-Day Total',
      resetView: 'Center Rwanda',
      centerMyArea: 'My District',
      legendLatest: 'Rainfall scale (reading amount):',
      legendSevenDay: 'Rainfall scale (7-day total):',
      statMyReadings: 'My readings',
      statMyReadingsSub: 'Synced to your private Google account',
      statThisWeek: 'My rain this week',
      statThisWeekSub: 'Total in the last 7 days',
      statThisMonth: 'My rain this month',
      statThisMonthSub: 'Current month total',
      statHeaviest: 'My heaviest rain',
      statHeaviestSub: 'Highest single reading',
      selectedReading: 'Selected reading',
      myReadingsHeading: 'My saved readings',
      tapPinHint: 'Tap a circle on the map or pick a reading below.',
      latestPhoto: 'Gauge photo',
      emptyMapTitle: 'No readings on your map yet',
      emptyMapDesc:
        'Your map shows your own district and personal gauge readings. Add your first reading to place it on the map.',
      communityTitle: 'Community readings',
      communityHint:
        'Public rain readings show rainfall, location, date, and contributor phone number. Email appears only when the contributor opts in.',
      communityPhone: 'Phone',
      communityEmail: 'Email',
      communityLoading: 'Loading shared readings...',
      communityEmpty: 'No one has shared a reading yet.',
      communityErrorPrefix: 'Community readings are unavailable:',
      communityLoadError: 'Could not load community readings. Check your connection and try again.',
      communityRemove: 'Stop sharing',
      communityRemoveConfirm:
        'Remove this reading from the community map? Your private copy will remain.',
      communityRemoveError: 'Could not remove the shared reading. Please try again.',
      quotaReached:
        'Google Maps Platform quota reached. If you manage this app,',
      quotaHelp:
        'visit the Maps developer site for instructions to update your account.',
      googleMapsLoadTitle: 'Unable to load Google Maps right now',
      googleMapsLoadDescription:
        'Your personal rainfall readings and statistics below are saved locally and remain available.',
      offlineBanner: 'You are offline. Showing the map and readings saved on this device.',
      saveOfflineArea: 'Save this area for offline use',
      savingOfflineArea: 'Saving map area...',
      offlineAreaPreparing: 'Preparing map download...',
      offlineAreaSaved: 'Map area saved for offline use.',
      offlineAreaAssets: 'map resources',
      offlineAreaFailedAssets: 'resources could not be downloaded',
      offlineAreaTooLarge:
        'This area exceeds the provider download limits. Zoom in and save a smaller area.',
      offlineAreaCacheLimit:
        'The 50 MB offline storage limit was reached; some resources may not be saved.',
      offlineAreaCancelled: 'Map download cancelled.',
      offlineAreaError: 'This area could not be saved for offline use.',
      cancelOfflineSave: 'Cancel download',
    },
    add: {
      title: 'Add Rain Gauge Reading',
      subtitle:
        'Choose your province and district, enter the rain in mm, add an optional photo and crop, and save privately.',
      chooseProvince: '1. Choose your province',
      chooseDistrict: '2. Choose your district',
      locationLabel: 'More specific location (Optional)',
      locationPlaceholder: 'Village, sector, or nearby place',
      locationHint:
        'Use GPS for a more precise point, or enter a nearby place. Coordinates are shared only if you choose public sharing.',
      gpsLocationButton: 'Use my current location',
      gpsLocating: 'Getting your GPS location...',
      gpsLocationReady: 'GPS location captured (estimated accuracy: {accuracy} m).',
      errGeolocationUnsupported: 'This browser does not support GPS location.',
      errGeolocationDenied: 'Location access was denied. Allow location access and try again.',
      errGeolocationUnavailable: 'Your current location is unavailable. Try again outdoors.',
      errGeolocationTimeout: 'Finding your location took too long. Please try again.',
      privacyChoiceLabel: 'Who can see this reading?',
      keepPrivateLabel: 'Keep private',
      shareReadingLabel: 'Public community sharing',
      sharePrivacyHint:
        'Readings stay private by default. Sign in from Settings to sync them across devices; enable public sharing there if you want readings on the community map.',
      shareSignInButton: 'Sign in with Google to share',
      shareSignedIn:
        'Public sharing requires sign-in and your consent in Settings. Otherwise, readings remain private.',
      shareSignInRequired: 'Sign in with Google before sharing a reading.',
      savedPrivateBannerTitle: 'Reading saved privately',
      savedSharedBannerTitle: 'Reading saved and shared',
      shareFailurePrefix: 'The reading is on this device, but cloud saving or sharing failed:',
      rainfallLabel: '3. Rainfall Measured (mm)',
      dateLabel: '4. Date',
      timeLabel: 'Time',
      photoLabel: '5. Photo of Rain Gauge (Optional)',
      photoHint: 'Make sure the full ruler scale and the water line are clear.',
      photoDropPrompt: 'Tap to take a photo or choose an image',
      photoTypes: 'JPG, PNG, or WEBP',
      photoAttached: 'Gauge photo attached',
      photoReady: 'Ready to save with your reading',
      cropLabel: '6. What crop do you grow? (Optional)',
      cropPlaceholder: 'Example: Climbing beans, Irish potatoes, maize',
      noteLabel: 'Field Note (Optional)',
      notePlaceholder: 'Example: Morning check after night rain',
      saveButton: 'Save Reading',
      savingButton: 'Saving reading...',
      savedBannerTitle: 'Reading saved',
      savedAtPrefix: 'Recorded on',
      savedApproximateLocation:
        'Google Maps was unavailable, so this is marked at the approximate center of the selected district.',
      myRecentReadings: 'My recent readings',
      fullHistory: 'Open history',
      tipsTitle: 'Quick Gauge Check Tips',
      tip1: 'Hold your eyes level with the water and read the bottom of the curve.',
      tip2: 'Check the gauge around 07:00 every morning if possible.',
      tip3: 'Empty the gauge after saving your reading and photo.',
      errChooseProvince: 'Please choose your province.',
      errChooseDistrict: 'Please choose your district.',
      errInvalidRain: 'Please enter rainfall between 0 and 500 mm.',
      errMissingDateTime: 'Please enter both the date and time.',
      errMapsNotReady: 'Google Maps is not ready. Check your Maps API key and try again.',
      errAddressNotFound:
        'Google could not find this location. Add a village, sector, or nearby place and try again.',
      errGeocodeFailed:
        'Google Geocoding failed. Check that the Geocoding API is enabled and try again.',
      errPhotoProcess: 'Unable to process this photo. Try a different image.',
      errSignIn: 'Google sign-in failed. Please try again.',
      errSave: 'Could not save this rainfall reading. Please try again.',
      errShare: 'The reading could not be shared with the community.',
    },
    guide: {
      title: 'Rain Gauge Guide',
      subtitle:
        'Learn how to place, build, photograph, and read your personal rain gauge accurately in millimetres.',
      practiceHeading: 'Practice reading your gauge',
      practiceHint: 'Drag the slider or tap directly on the water scale inside the bottle.',
      readingPrefix: 'Reading:',
      sliderLabel: 'Adjust water level in millimetres',
      useValueButton: 'Use this value in Add Reading',
      svgLabels: {
        funnel: 'Funnel catches rain',
        waterLevel: 'Water level (read bottom of curve)',
        scale: 'Millimetre scale (1 mm & 10 mm)',
        zeroMark: '0 mm sits at flat bottom',
      },
      howToReadHeading: 'How to read your gauge',
      readSteps: [
        {
          title: '1. Place in an open space',
          detail:
            'Keep the gauge away from trees, roofs, and walls. Mount it straight upright on a post about 1 m above the ground.',
        },
        {
          title: '2. Read at the same time daily',
          detail:
            'Measure at the same time every day, ideally around 07:00 in the morning, so daily totals are fair to compare.',
        },
        {
          title: '3. Look at eye level',
          detail:
            'Bend down so your eyes match the water surface and read the bottom of the curved water line (meniscus).',
        },
        {
          title: '4. Record, then empty',
          detail:
            'Save the reading in mm inside this app, then empty the bottle completely so it is ready for tomorrow.',
        },
        {
          title: '5. Take a clear photo',
          detail:
            'Photograph the gauge with the full ruler and water level visible against a plain background.',
        },
      ],
      howToMakeHeading: 'How to make your gauge',
      materialsHeading: 'Materials needed',
      materials: [
        'A straight-sided clear plastic bottle or glass jar',
        'A funnel that fits the top opening cleanly',
        'A waterproof ruler or permanent marker',
        'A sturdy wooden post or stand (~1 m tall)',
      ],
      makeStepsHeading: 'Steps to mark the scale',
      makeSteps: [
        'Choose a bottle with straight vertical walls from bottom to top.',
        'If the bottom of the bottle is curved or bumpy, pour water in until the uneven bottom is just covered to a flat surface, and mark that line as 0 mm.',
        'Place a waterproof millimetre ruler along the straight side starting right at 0 mm, or mark every 1 mm and draw a longer line with a number every 10 mm.',
        'Attach the gauge firmly upright on the 1 m post and place the funnel on top.',
      ],
      sameBottleNote:
        'Tip: Always keep using the same bottle and funnel width so your daily readings stay consistent from one season to the next.',
      photoTipsHeading: 'Good photo / Bad photo tips',
      goodPhotoTitle: 'Good photo',
      goodPhotoTips: [
        'Hold the phone level with the water line',
        'Keep the full millimetre scale in the frame',
        'Stand so there are no shadows or bright glare on the bottle',
        'Keep the gauge mark clearly visible',
      ],
      badPhotoTitle: 'Avoid these mistakes',
      badPhotoTips: [
        'Tilting the phone from high above or below',
        'Cutting off the 0 mm mark or top numbers',
        'Taking photos in dark shade or strong sun glare',
        'Blocking the scale with fingers or leaves',
      ],
    },
    history: {
      title: 'My Rainfall History',
      subtitle:
        'See how much rain you recorded over time to plan planting, weeding, and drainage.',
      filterAllDistricts: 'All my districts',
      range7d: '7 Days',
      range14d: '14 Days',
      rangeAll: 'All',
      bars: 'Bars',
      line: 'Line',
      latestReading: 'Latest reading',
      totalRain: 'Total rain',
      rainyDays: 'Rainy days',
      peakRain: 'Peak day',
      logbookHeading: 'My Saved Measurements',
      addReadingButton: 'Add reading',
      colDate: 'Date & Time',
      colLocation: 'District',
      colRain: 'Rainfall',
      colLevel: 'Intensity',
      colCrop: 'Crop',
      colNotes: 'Notes',
      colPhoto: 'Photo',
      colAction: 'Action',
      viewPhoto: 'View photo',
      noPhoto: 'None',
      emptyTitle: 'No readings yet. Tap + to add your first reading.',
      logFirstReading: 'Add First Reading',
    },
    advice: {
      title: 'My Advice',
      subtitle:
        'Simple, practical farming guidance based on your province, district, crop, and rain readings.',
      locationBannerLabel: 'Guidance for',
      currentSeasonLabel: 'Current season',
      simplifyButton: 'Phrase in simpler wording',
      simplifyingButton: 'Simplifying wording...',
      simplifiedBadge: 'Simple wording active',
      resetWordingButton: 'Show standard rules text',
      section1Title: '1. What to plant now',
      section1Subtitle: 'Crops suited to your province, season, and recent rainfall.',
      bestWindowLabel: 'Best planting window',
      yourCropNoteTitle: 'Note for your crop',
      section2Title: '2. My rain this season',
      myMonthTotalLabel: 'My rain this month',
      provinceTypicalLabel: 'Typical value for province',
      noComparisonData: 'No comparison data yet',
      section3Title: '3. Climate change: what is happening and how to adapt',
      section3ActionsHeading: 'Practical actions you can take on your farm',
      section4Title: '4. What next?',
      nextTwoWeeksHeading: 'Next 2 weeks',
      nextSeasonHeading: 'Next season',
      disclaimer:
        'This is general guidance based on your readings. Confirm with your local agronomist or the Rwanda Agriculture Board.',
      quickToolsHeading: 'Personal farm tools',
      phraseError: 'Could not phrase advice right now. Showing standard guidance.',
    },
    pages: {
      intro: 'Welcome',
      map: 'Map',
      add: 'Add Reading',
      guide: 'Rain Gauge Guide',
      history: 'History',
      advice: 'My Advice',
      water: 'Harvest Water',
      diary: 'My Farm Diary',
      impact: 'My Impact',
      python: 'Python Code',
      download: 'Download app',
      settings: 'Settings',
    },
    diary: {
      title: 'My Farm Diary',
      subtitle: 'Keep private notes of your planting dates, harvests, and field observations.',
      addHeading: 'Add diary note',
      typeLabel: 'Entry type',
      types: {
        planting: 'Planting',
        harvest: 'Harvest',
        observation: 'Field note',
      },
      notesPlaceholder: 'Example: Planted climbing beans on lower terrace',
      saveButton: 'Save to My Diary',
      entriesHeading: 'My Diary Entries',
      emptyText: 'No diary entries yet. Log your first planting or harvest note.',
      errCropRequired: 'Please enter the crop name.',
      errDateRequired: 'Please select a date.',
    },
    water: {
      title: 'Harvest Water',
      subtitle:
        'Estimate how much clean rainwater you can collect from your roof this month using your own readings.',
      calculatorTitle: 'Roof rainwater estimator',
      calculatorSubtitle: 'Based on your recorded rainfall this month and your roof size.',
      roofAreaLabel: 'Roof catchment area',
      monthRainLabel: 'My rain this month',
      estimatedHarvestLabel: 'Estimated water collected',
      jerrycansLabel: '20 L jerrycans filled',
      tipsHeading: 'Simple rainwater harvesting steps',
      tips: [
        'Clean roof gutters and add a simple mesh screen to keep leaves out.',
        'Discard the first few minutes of roof runoff after a long dry spell.',
        'Keep storage tanks and jerrycans covered to keep water clean and prevent mosquitoes.',
        'Use stored water for vegetable seedlings and kitchen gardens during short dry spells.',
      ],
      formulaNote: 'Estimate assumes 1 mm of rain gives 1 L per m² at 80% collection efficiency.',
    },
    impact: {
      title: 'My Impact',
      subtitle: 'Track your personal recording streak, farm diary habits, and rainfall alerts.',
      daysLoggedLabel: 'Days recorded',
      totalRecordedLabel: 'Total rain logged',
      diaryEntriesLabel: 'Diary notes',
      photosLoggedLabel: 'Gauge photos',
      alertsHeading: 'My Rainfall & Farm Alerts',
      milestoneTitle: 'Personal tracking milestone',
      milestoneReady:
        'Great consistency! You have logged 7 or more days of rainfall to guide your farm timing.',
      milestoneStart:
        'Record at least 7 days of readings to build a stronger seasonal picture for your farm.',
    },
    imvuraAi: {
      title: 'Imvura AI',
      subtitle: 'Answers questions using your own rain data',
      openButton: 'Ask Imvura AI',
      clearChat: 'Clear chat',
      welcomeMessage:
        'Hello! I can answer questions about your rain, your crops, and how to adapt to changing weather.',
      suggestions: [
        'How much rain did I get this week?',
        'What should I plant now?',
        'Do I need to water today?',
        'Why is my rain pattern changing?',
        'What should I do next?',
      ],
      inputPlaceholder: 'Ask a question in English or Kinyarwanda...',
      send: 'Send',
      micStart: 'Speak your question',
      micStop: 'Stop listening',
      micUnsupported: 'Voice input is not supported in this browser. Please type your question.',
      typing: 'Imvura AI is thinking...',
      offlineError: "I can't answer right now. You can still add readings and see your advice.",
      openPagePrefix: 'Open',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage your location defaults, display preferences, and private data.',
      profileSection: 'My Farm Location & Crop',
      phoneNumberLabel: 'Phone number (required for public readings)',
      phoneNumberHint: 'Use an international format, for example +250 7xx xxx xxx.',
      shareEmailLabel: 'Also show my Google account email publicly',
      contactConsentLabel:
        'I agree that my phone number and any selected email will be public alongside my readings.',
      contactPublicWarning:
        'Investor contact details are visible to anyone on the public community map.',
      saveProfile: 'Save defaults',
      profileSaved: 'Defaults saved to your Google account.',
      appearanceSection: 'Display & Language',
      languageLabel: 'Language',
      dangerSection: 'Private Data Controls',
      dangerDescription:
        'Your readings, farm profile, diary, and AI chat are saved privately to your Google account. Rain readings are public on the community map; photos, notes, and other personal data stay private.',
      deleteAllButton: 'Delete all my data',
      confirmDeleteTitle: 'Delete all your saved readings?',
      confirmDeleteBody:
        'This permanently deletes your cloud-saved readings, photos, farm profile, diary, and AI chat from your Google account. Public rain readings will also be removed from the community map.',
      confirmDeleteAction: 'Yes, delete everything',
      deletedConfirmation: 'All your personal data has been deleted from your Google account.',
      installSection: 'Install this app',
      installDescription:
        'Install Rain Map on this device. Maps and AI features need an internet connection.',
      installButton: 'Install app',
      installInstructions:
        'On Android, open this site in Chrome and choose “Install app” from the menu. On iPhone, use Safari’s Share menu and choose “Add to Home Screen”. On desktop, look for “Install” in the browser menu. Installation requires the published site to use HTTPS.',
      installedLabel: 'The app is installed on this device.',
      installError:
        'Could not start installation. Use your browser menu to install the app.',
      offlineMapsSection: 'Offline map storage',
      offlineMapUsage: 'Saved map resources',
      clearOfflineMaps: 'Delete saved map',
      confirmClearOfflineMaps: 'Delete all downloaded map areas from this device?',
      confirmClearOfflineMapsButton: 'Yes, delete maps',
      offlineMapsCleared: 'Saved offline map data was deleted.',
      offlineMapClearError: 'Could not delete the saved offline map data.',
    },
    python: {
      title: 'Python, Streamlit & Folium Guide',
      subtitle:
        'Written for secondary school students learning how to build weather tools. Read how each part works, then copy the files and run streamlit run app.py.',
      copyLabel: 'Copy',
      copiedLabel: 'Copied',
      fileListLabel: 'Python project files',
      fileSummaries: {
        app: 'Builds the 3 Streamlit screens: the Folium map of Rwanda, the Add Reading form with photo upload, and the History chart.',
        database:
          'Sets up SQLite (rain_map.db), seeds sample Rwandan rain gauges and readings, and saves new measurements + photos.',
        requirements:
          'Lists the 4 Python packages needed to run the Streamlit + Folium app.',
      },
      explanations: [
        {
          step: '01. Storing data in SQLite (database.py)',
          body: 'SQLite saves your data in a single file called rain_map.db. We create two tables: gauges (where each rain gauge is located in Rwanda) and readings (the date, time, photo path, and rainfall in mm). Using a FOREIGN KEY links every reading to a real gauge.',
        },
        {
          step: '02. Capturing field measurements (st.form)',
          body: 'In Streamlit, st.form groups the gauge dropdown, rainfall number box, photo uploader, and date/time inputs together. Nothing is saved until the farmer clicks "Save Reading", which avoids half-finished entries.',
        },
        {
          step: '03. Drawing rainfall pins with Folium (folium.CircleMarker)',
          body: 'We center the map on Rwanda at latitude -1.94, longitude 29.87. For each gauge, get_rain_color() picks blue, teal, amber, or red based on millimeters of rain, and the circle radius grows larger when rainfall increases.',
        },
        {
          step: '04. Charting history over time (st.bar_chart)',
          body: 'When a student or farmer picks a gauge on the History tab, database.get_gauge_history() queries SQLite sorted by date. Pandas turns the rows into a table, and st.bar_chart draws rainfall over time.',
        },
      ],
    },
    drive: {
      title: 'Google Drive Personal Backup',
      subtitle:
        'Optionally save a private backup of your own rain readings and farm settings in your personal Google Drive.',
      signInHint:
        'Sign in with your Google account to back up, export to CSV, or restore your personal readings across devices.',
      signInButton: 'Sign in with Google',
      signingIn: 'Signing in...',
      signedInAs: 'Connected to Google Drive as',
      signOutButton: 'Sign out',
      backupButton: 'Back up to Google Drive',
      backingUp: 'Saving backup...',
      exportCsvButton: 'Export CSV to Drive',
      exportingCsv: 'Exporting CSV...',
      refreshButton: 'Refresh files',
      filesHeading: 'Your Rain Map files in Google Drive',
      noFilesYet: 'No Rain Map backup files found in your Google Drive yet.',
      restoreButton: 'Restore',
      restoring: 'Restoring...',
      openInDrive: 'Open in Drive',
      deleteFileButton: 'Delete',
      backupCreatedMsg: 'Private backup saved to your Google Drive.',
      backupUpdatedMsg: 'Your Google Drive backup has been updated.',
      csvExportedMsg: 'CSV rainfall logbook exported to your Google Drive.',
      restoredMsg: 'Readings and farm profile restored from Google Drive.',
      deletedMsg: 'File deleted from your Google Drive.',
      confirmOverwriteTitle: 'Update existing Google Drive backup?',
      confirmOverwriteBody:
        'This will overwrite your existing backup file in Google Drive with your current readings and settings on this device.',
      confirmOverwriteAction: 'Overwrite backup',
      confirmRestoreTitle: 'Restore readings from Google Drive?',
      confirmRestoreBody:
        'This will replace the readings and farm defaults currently saved on this device with the data inside this backup file.',
      confirmRestoreAction: 'Restore from backup',
      confirmDeleteTitle: 'Delete file from Google Drive?',
      confirmDeleteBody:
        'This will permanently delete the selected file from your Google Drive. This action cannot be undone.',
      confirmDeleteAction: 'Yes, delete file',
      authError: 'Google Drive sign-in expired. Please sign in again.',
      signInError: 'Could not sign in to Google Drive. Please try again.',
      loadError: 'Could not load Google Drive files. Check your connection and try again.',
      backupError: 'Could not save the backup to Google Drive. Please try again.',
      csvError: 'Could not export the CSV to Google Drive. Please try again.',
      actionError: 'The Google Drive action failed. Please try again.',
    },
    footer: {
      tagline: 'Hyperlocal Rain Map · Personal rainfall logbook for Rwanda farmers',
      storageNote: 'Your personal records sync to your private Google account',
    },
  },
  rw: {
    appTitle: 'Ikarita y’Imvura',
    metaDescription:
      'Ikarita ikurikirana imvura, igitabo cy’ibipimo n’imbonerahamwe y’amateka y’imvura ku bahinzi bo mu Rwanda.',
    account: {
      title: 'Injira kugira ngo ubike amakuru yawe',
      description:
        'Koresha konti ya Google kugira ngo ubike ibipimo, umwirondoro w’umurima, igitabo n’ibiganiro bya Imvura AI ku bikoresho bitandukanye.',
      signInButton: 'Komeza ukoresheje Google',
      signingIn: 'Turahuza na Google…',
      loading: 'Turagenzura konti yawe…',
      loadingData: 'Turimo gufungura no kurinda amakuru yawe…',
      signInError: 'Kwinjira muri Google ntibyashobotse. Ongera ugerageze.',
      unauthorizedDomain:
        'Urubuga ukoresha ntirwemerewe kwinjirwaho. Saba umuyobozi wa porogaramu kurwongera muri Firebase Authentication.',
      popupBlocked:
        'Mushakisha yabujije kwinjira muri Google. Emerera uru rubuga gufungura utundi dufunguka hanyuma wongere ugerageze.',
      syncError: 'Amakuru yawe ntiyabashije kubikwa muri konti ya Google.',
      retry: 'Ongera ugerageze kubika',
      signOut: 'Sohoka',
      signedInAs: 'Winjiye nka',
      contactRequired:
        'Andika nimero ya telefoni yemewe kandi wemere gusangiza abantu amakuru yawe muri Igenamiterere mbere yo kubika igipimo rusange.',
      invalidPhone: 'Andika nimero ya telefoni yemewe ifite imibare 7 kugeza kuri 15.',
    },
    nav: {
      intro: 'Murakaza neza',
      map: 'Ikarita',
      mapShort: 'Ikarita',
      add: 'Ongeramo',
      addShort: 'Ongeramo',
      guide: 'Igipimo',
      guideShort: 'Igipimo',
      history: 'Amateka',
      historyShort: 'Amateka',
      advice: 'Inama Zanjye',
      adviceShort: 'Inama',
      python: 'Kode ya Python',
      pythonShort: 'Kode',
      download: 'Manura porogaramu',
      downloadShort: 'Manura',
      settings: 'Igenamiterere',
    },
    downloadPage: {
      title: 'Shyira Ikarita y’Imvura ku gikoresho',
      intro:
        'Shyira porogaramu ku gikoresho cyawe kugira ngo ufungure vuba ikarita y’imvura n’ibikoresho by’umurima.',
      installButton: 'Shyira porogaramu',
      installed: 'Porogaramu yamaze gushyirwa kuri iki gikoresho.',
      installInstructionsTitle: 'Uko wayishyira ukoresheje mushakisha',
      androidInstructions:
        'Android: Fungura uru rubuga muri Chrome, ukande menu, uhitemo “Install app” cyangwa “Add to Home screen”.',
      iosInstructions:
        'iPhone cyangwa iPad: Fungura uru rubuga muri Safari, ukande Share, uhitemo “Add to Home Screen”.',
      desktopInstructions:
        'Mudasobwa: Koresha ikimenyetso cyo gushyiraho porogaramu kiri muri aderesi ya mushakisha cyangwa uhitemo “Install app” muri menu.',
      shareButton: 'Sangiza abandi porogaramu',
      copied: 'Aderesi ya porogaramu yakoporowe.',
      shareFallback: 'Koporora cyangwa wohereze iyi aderesi kugira ngo ufungure porogaramu ku kindi gikoresho.',
      qrTitle: 'Sikana kugira ngo ufungure porogaramu ku kindi gikoresho',
      offlineTitle: 'Yikoreshe nta interineti',
      offlineDescription:
        'Umaze kuyifungura ufite interineti, ibice by’ingenzi n’amakarita wabikije birakomeza gukora nta interineti. Amakuru mashya n’ugusangiza bisaba interineti.',
    },
    intro: {
      eyebrow: 'Umufasha mu gukurikirana imvura mu Rwanda',
      title: 'Buri gitonyanga gifite akamaro.',
      subtitle:
        'Reba imvura igwa hafi yawe, wandike iyaguye mu murima wawe, kandi ukoreshe ibyo wapimye mu gutegura ibikorwa bizakurikiraho.',
      platformStatement:
        'Duhindura amakuru y’imvura mo ibyemezo by’ubuhinzi bihambiriye ku bumenyi. Urubuga rwacu rufasha abahinzi gukurikirana imvura no gufata ibyemezo byiza byo gutera no gusarura, no gufasha abashoramari kumenya uturere dufite amahirwe meza mu buhinzi.',
      tagline: 'Guhindura Amakuru y’Imvura Kugeza ku Mahirwe yo mu Buhinzi. 🌱',
      mapTitle: 'Reba ikarita y’imvura',
      mapDescription:
        'Reba ibipimo by’imvura biheruka mu Rwanda kugira ngo umenye uko ikirere kimeze hafi yawe.',
      readingTitle: 'Pima imvura yo mu murima wawe',
      readingDescription:
        'Andika ingano y’imvura, aho yapimiwe, igihingwa n’ibindi bisobanuro kugira ngo ukurikirane uko ihinduka.',
      adviceTitle: 'Tegura ukoresheje inama z’aho uri',
      adviceDescription:
        'Koresha ibipimo byawe n’amakuru y’umurima kugira ngo urebe incamake y’imvura n’inama z’ibihingwa.',
      historyTitle: 'Bika amateka y’umurima wawe',
      historyDescription:
        'Ongera urebe amateka y’imvura, wandike ibijyanye no gutera, gusarura n’ibyo wabonye mu murima.',
      howTitle: 'Uko watangira mu buryo bworoshye',
      steps: [
        {
          title: 'Reba aho uherereye',
          description: 'Fungura ikarita urebe ibipimo by’imvura biri hafi yawe.',
        },
        {
          title: 'Andika ibyo wapimye',
          description: 'Andika imvura yo mu gipimo cyawe igihe cyose uyipimye.',
        },
        {
          title: 'Menya kandi utegure',
          description: 'Koresha amateka n’inama mu gufata ibyemezo by’ubuhinzi.',
        },
      ],
      mapAction: 'Reba ikarita y’imvura',
      accountAction: 'Injira cyangwa wiyandikishe ukoresheje Google',
    },
    theme: {
      standard: 'Bisanzwe',
      sunlight: 'Izuba',
      dark: 'Ijoro',
      modeLabel: 'Uko bigaragara',
    },
    common: {
      floatingAdd: '+ Ongeramo',
      addReading: 'Ongeramo Igipimo',
      viewHistory: 'Reba Amateka',
      viewOnMap: 'Reba ku Ikarita',
      seeMyAdvice: 'Reba inama zanjye',
      loading: 'Turi gutegura ibipimo byawe...',
      retry: 'Ongera ugerageze',
      close: 'Funga',
      cancel: 'Hagarika',
      enlarge: 'Komeza urebe',
      noReadingsEmpty: 'Nta bipimo urabika. Kanda + ushyiremo icya mbere.',
      mmUnit: 'mm',
      readingsSaved: 'ibipimo bibitswe',
      cropLabel: 'Igihingwa',
      lastUpdatedLabel: 'Byapimwe ku wa',
      deleteReading: 'Siba igipimo',
      privacyNote:
        'Umwirondoro wawe uguma ari ibanga. Ibipimo bigaragara ku ikarita hamwe na nimero yawe umaze kubyemera.',
      provinceLabel: 'Intara',
      districtLabel: 'Akarere',
      primaryNavigation: 'Urutonde rw’ingenzi',
      mobileNavigation: 'Urutonde rwo hasi rwa telefoni',
      language: 'Ururimi',
      removePhoto: 'Kuraho ifoto yashyizweho',
      dateRange: 'Igihe cy’amatariki',
      chartStyle: 'Uko imbonerahamwe igaragara',
    },
    rainLevels: {
      dry: { label: 'Nta mvura', description: 'Nta mvura yaguye (0 mm)' },
      light: { label: 'Imvura nke', description: 'Imvura yoroheje (0.1 kugeza 5 mm)' },
      moderate: { label: 'Iringaniye', description: 'Imvura nziza ku bihingwa (5 kugeza 25 mm)' },
      heavy: { label: 'Nyinshi', description: 'Imvura nyinshi (25 kugeza 50 mm)' },
      very_heavy: { label: 'Nyinshi cyane', description: 'Imvura y’umuvumba (hejuru ya 50 mm)' },
    },
    map: {
      title: 'Ikarita Yanjye y’Imvura',
      subtitle:
        'Reba amakuru yawe bwite n’ibipimo rusange by’abaturage kuri iyi karita.',
      latestSwitch: 'Igipimo giheruka',
      sevenDaySwitch: 'Iminsi 7 yose',
      resetView: 'Garura u Rwanda',
      centerMyArea: 'Akarere kanjye',
      legendLatest: 'Igipimo cy’imvura:',
      legendSevenDay: 'Igiteranyo cy’iminsi 7:',
      statMyReadings: 'Ibipimo byanjye',
      statMyReadingsSub: 'Bibikwa muri konti yawe bwite ya Google',
      statThisWeek: 'Imvura y’iki cyumweru',
      statThisWeekSub: 'Igiteranyo cy’iminsi 7 ishize',
      statThisMonth: 'Imvura y’uku kwezi',
      statThisMonthSub: 'Igiteranyo cy’uku kwezi',
      statHeaviest: 'Imvura nyinshi napimye',
      statHeaviestSub: 'Igipimo kinini cyane',
      selectedReading: 'Igipimo wahisemo',
      myReadingsHeading: 'Ibipimo byanjye bibitswe',
      tapPinHint: 'Kanda uruziga ku ikarita cyangwa uhitemo hasi.',
      latestPhoto: 'Ifoto y’igipimo',
      emptyMapTitle: 'Nta bipimo biri ku ikarita yawe',
      emptyMapDesc:
        'Ikarita yerekana akarere kawe n’ibipimo byawe gusa. Shyiramo igipimo cya mbere kugira ngo kigaragare.',
      communityTitle: 'Ibipimo by’abaturage',
      communityHint:
        'Ibipimo rusange bigaragaza imvura, ahantu, itariki na nimero ya telefoni. Imeri igaragara gusa iyo nyirayo abyemeye.',
      communityPhone: 'Telefoni',
      communityEmail: 'Imeri',
      communityLoading: 'Turimo gushaka ibipimo byasangiwe...',
      communityEmpty: 'Nta muntu urasangiza abandi igipimo.',
      communityErrorPrefix: 'Ibipimo by’abaturage ntibiboneka:',
      communityLoadError:
        'Ibipimo by’abaturage ntibyafungutse. Reba interineti wongere ugerageze.',
      communityRemove: 'Reka kugisangiza abandi',
      communityRemoveConfirm:
        'Kuraho iki gipimo ku ikarita y’abaturage? Kopi yawe bwite iragumaho.',
      communityRemoveError: 'Igipimo gisangiwe nticyakuweho. Ongera ugerageze.',
      quotaReached:
        'Umubare ntarengwa wa Google Maps Platform uragezweho. Niba ushinzwe iyi porogaramu,',
      quotaHelp:
        'sura urubuga rw’abakora porogaramu za Maps urebe uko wavugurura konti yawe.',
      googleMapsLoadTitle: 'Ubu Google Maps ntishoboye gufunguka',
      googleMapsLoadDescription:
        'Ibipimo byawe bwite by’imvura n’imibare iri hasi bibitswe kuri iki gikoresho kandi uracyabibona.',
      offlineBanner: 'Nta interineti ihari. Hagaragazwa ikarita n’ibipimo byabitswe kuri iki gikoresho.',
      saveOfflineArea: 'Bika aka gace kugira ngo ukoreshe nta interineti',
      savingOfflineArea: 'Turi kubika akarere...',
      offlineAreaPreparing: 'Turi gutegura ikarita...',
      offlineAreaSaved: 'Akarere kabitswe kugira ngo kakoreshejwe nta interineti.',
      offlineAreaAssets: 'ibice by’ikarita',
      offlineAreaFailedAssets: 'ibice ntibyashoboye gukururwa',
      offlineAreaTooLarge:
        'Aka gace karenze ingano yemerewe. Kwegera ikarita maze ubike agace gato.',
      offlineAreaCacheLimit:
        'Ububiko bwa MB 50 bwuzuye; hari ibice bishobora kutabikwa.',
      offlineAreaCancelled: 'Gukurura ikarita byahagaritswe.',
      offlineAreaError: 'Akarere ntikabashije kubikwa kugira ngo kakoreshejwe nta interineti.',
      cancelOfflineSave: 'Hagarika gukurura',
    },
    add: {
      title: 'Ongeramo Igipimo cy’Imvura',
      subtitle:
        'Hitamo intara n’akarere kawe, wandike milimetero (mm) z’imvura, ushyireho ifoto n’igihingwa niba ubishaka.',
      chooseProvince: '1. Hitamo intara yawe',
      chooseDistrict: '2. Hitamo akarere kawe',
      locationLabel: 'Aho uherereye neza (Si itegeko)',
      locationPlaceholder: 'Umudugudu, umurenge, cyangwa ahazwi hafi',
      locationHint:
        'Koresha GPS kugira ngo werekane aho igipimo cyafatiwe neza, cyangwa wandike ahantu hazwi hafi. Aho uherereye hasangizwa gusa uhisemo gusangiza abandi.',
      gpsLocationButton: 'Koresha aho ndi ubu',
      gpsLocating: 'Biri gushaka aho uri...',
      gpsLocationReady: 'Aho uri hafashwe na GPS (ubusobanuro bugereranyijwe: metero {accuracy}).',
      errGeolocationUnsupported: 'Iyi mushakisha ntishobora gukoresha GPS.',
      errGeolocationDenied: 'Ntiwemereye gukoresha aho uri. Emera ubusabe bwa GPS wongere ugerageze.',
      errGeolocationUnavailable: 'Aho uri ntihabonetse. Gerageza uri ahafunguye.',
      errGeolocationTimeout: 'Gushaka aho uri byatinze. Ongera ugerageze.',
      privacyChoiceLabel: 'Ni bande bashobora kubona iki gipimo?',
      keepPrivateLabel: 'Gumana ibanga',
      shareReadingLabel: 'Kugisangira ku ikarita rusange',
      sharePrivacyHint:
        'Ibipimo bigumana ibanga byanze bikunze. Injira muri Google mu Igenamiterere kugira ngo bihuzwe ku bikoresho byawe; ushobora no kwemera kubisangiza abandi ku ikarita rusange.',
      shareSignInButton: 'Injira kuri Google kugira ngo ugisangize abandi',
      shareSignedIn:
        'Kugisangiza abandi bisaba kwinjira no kubyemera mu Igenamiterere. Bitabaye ibyo, ibipimo biguma ari ibanga.',
      shareSignInRequired: 'Injira kuri Google mbere yo gusangiza abandi igipimo.',
      savedPrivateBannerTitle: 'Igipimo cyabitswe ku giti cyawe',
      savedSharedBannerTitle: 'Igipimo cyabitswe kandi gisangiwe',
      shareFailurePrefix: 'Igipimo kiri kuri iki gikoresho, ariko kubika mu bubiko cyangwa kugisangiza byanze:',
      rainfallLabel: '3. Ingano y’Imvura (mm)',
      dateLabel: '4. Itariki',
      timeLabel: 'Isaha',
      photoLabel: '5. Ifoto y’Igipimo (Si itegeko)',
      photoHint: 'Reba ko imirongo y’igipimo n’amazi bigaragara neza.',
      photoDropPrompt: 'Kanda hano ufate ifoto cyangwa uyihitemo',
      photoTypes: 'JPG, PNG, cyangwa WEBP',
      photoAttached: 'Ifoto yashyizweho',
      photoReady: 'Yiteguye kubikanwa n’igipimo',
      cropLabel: '6. Uhinga iki? (Si itegeko)',
      cropPlaceholder: 'Urugero: Ibishyimbo, ibirayi, ibigori',
      noteLabel: 'Icyo wabonye (Si itegeko)',
      notePlaceholder: 'Urugero: Imvura yaguye nijoro',
      saveButton: 'Bika Igipimo',
      savingButton: 'Biri kubikwa...',
      savedBannerTitle: 'Igipimo cyabitswe',
      savedAtPrefix: 'Byapimwe ku wa',
      savedApproximateLocation:
        'Google Maps ntiyari ihari, bityo igipimo cyashyizwe hafi hagati mu karere wahisemo.',
      myRecentReadings: 'Ibipimo byanjye biheruka',
      fullHistory: 'Reba amateka yose',
      tipsTitle: 'Inama zo gupima neza',
      tip1: 'Reba ku rwego rw’amaso maze usome munsi y’umurongo ugoramye w’amazi.',
      tip2: 'Pima buri munsi mu gitondo hafi saa moya (07:00) igihe cyose bishoboka.',
      tip3: 'Mena amazi nyuma yo kubika umubare n’ifoto.',
      errChooseProvince: 'Banza uhitemo intara yawe.',
      errChooseDistrict: 'Banza uhitemo akarere kawe.',
      errInvalidRain: 'Andika umubare w’imvura uri hagati ya 0 na 500 mm.',
      errMissingDateTime: 'Shyiramo itariki n’isaha.',
      errMapsNotReady: 'Google Maps ntirateguwe. Reba API key ya Maps wongere ugerageze.',
      errAddressNotFound:
        'Google ntiyabonye aho hantu. Ongeramo umudugudu, umurenge cyangwa ahazwi hafi wongere ugerageze.',
      errGeocodeFailed:
        'Google Geocoding yanze gukora. Reba ko Geocoding API ikora wongere ugerageze.',
      errPhotoProcess: 'Ifoto ntiyatunganyijwe. Gerageza gukoresha indi foto.',
      errSignIn: 'Kwinjira muri Google byanze. Ongera ugerageze.',
      errSave: 'Igipimo cy’imvura nticyabitswe. Ongera ugerageze.',
      errShare: 'Igipimo nticyashoboye gusangizwa abandi.',
    },
    guide: {
      title: 'Igipimo cy’Imvura',
      subtitle:
        'Wige uko bashinga, bakora, bafotora, kandi basoma igipimo cy’imvura mu milimetero (mm).',
      practiceHeading: 'Imenyereze gusoma igipimo',
      practiceHint: 'Kurura agashusho cyangwa ukande ku murongo w’amazi mu icupa.',
      readingPrefix: 'Igipimo:',
      sliderLabel: 'Hindura urwego rw’amazi muri milimetero',
      useValueButton: 'Koresha uyu mubare muri Ongeramo',
      svgLabels: {
        funnel: 'Agafurufuru gakusanya imvura',
        waterLevel: 'Urwego rw’amazi (soma munsi y’umukoboko)',
        scale: 'Imirongo ya milimetero (1 mm na 10 mm)',
        zeroMark: '0 mm iba hasi ku ndiba iringaniye',
      },
      howToReadHeading: 'Uko basoma igipimo',
      readSteps: [
        {
          title: '1. Gishyire ahantu hafunguye',
          detail:
            'Kigire kure y’ibiti, ibisenge, n’inkuta. Gishyire gihagarara neza ku giti gifite uburebure bwa metero 1.',
        },
        {
          title: '2. Pima ku isaha imwe buri munsi',
          detail:
            'Pima ku isaha imwe buri munsi, byiza mu gitondo saa moya (07:00), kugira ngo ibipimo by’iminsi bihure neza.',
        },
        {
          title: '3. Reba ku rwego rw’amaso',
          detail:
            'Unama kugeza amaso ahuye n’amazi maze usome igipimo aho umurongo w’amazi ugoramye ugarukira hasi.',
        },
        {
          title: '4. Andika maze umene amazi',
          detail:
            'Bika igipimo muri mm muri iyi porogaramu, hanyuma umene amazi yose kugira ngo igipimo gikore ejo.',
        },
        {
          title: '5. Fata ifoto igaragara neza',
          detail:
            'Fotora igipimo imirongo yose n’amazi bigaragara inyuma hafite ibara rimwe ryoroheje.',
        },
      ],
      howToMakeHeading: 'Uko wakora igipimo cyawe',
      materialsHeading: 'Ibikoresho bikenewe',
      materials: [
        'Icupa rya pulasitike cyangwa ikirahure kibonerana gifite impande ziringaniye',
        'Agafurufuru gakwira ku munwa w’icupa neza',
        'Iruleri idashira cyangwa ikaramu idahanagurika',
        'Igitsina cy’igiti gikomeye cya metero 1',
      ],
      makeStepsHeading: 'Intambwe zo gushyiraho imirongo',
      makeSteps: [
        'Hitamo icupa rifite impande zigororotse kuva hasi kugera hejuru.',
        'Niba indiba y’icupa itaringanije, sukamo amazi kugeza igihe igice kiramye cyuzuye neza, maze ushyireho umurongo wa 0 mm.',
        'Fata iruleri ya milimetero utangire kuri 0 mm, ushyireho agashusho kuri buri 1 mm n’umurongo muremure kuri buri 10 mm.',
        'Boha icupa rihagarare neza ku giti cya metero 1 maze ushyireho agafurufuru hejuru.',
      ],
      sameBottleNote:
        'Inama: Komeza ukoreshe icupa rimwe n’agafurufuru kamwe kugira ngo ibipimo byawe bya buri gihembwe bigereranywe neza.',
      photoTipsHeading: 'Ifoto nziza / Ifoto mbi',
      goodPhotoTitle: 'Ifoto nziza',
      goodPhotoTips: [
        'Fata telefoni iringaniye n’urwego rw’amazi',
        'Imirongo yose ya milimetero igaragare mu ifoto',
        'Irinde igicucu n’urumuri rwinshi rurabagirana ku icupa',
        'Ikimenyetso cy’igipimo kigaragare neza',
      ],
      badPhotoTitle: 'Ibintu byo kwirinda',
      badPhotoTips: [
        'Kurarika telefoni uyirebesha hejuru cyangwa hasi cyane',
        'Gukata umurongo wa 0 mm cyangwa imibare yo hejuru',
        'Gufotora mu mwijima cyangwa izuba rikubita ku icupa',
        'Gupfuka imirongo n’intoki cyangwa amababi',
      ],
    },
    history: {
      title: 'Amateka Yanjye y’Imvura',
      subtitle:
        'Reba uko imvura yaguye mu bipimo byawe kugira ngo utegure guhinga no kubagara.',
      filterAllDistricts: 'Uturere twanjye twose',
      range7d: 'Iminsi 7',
      range14d: 'Iminsi 14',
      rangeAll: 'Yose',
      bars: 'Inkingi',
      line: 'Umurongo',
      latestReading: 'Giheruka',
      totalRain: 'Yose hamwe',
      rainyDays: 'Iminsi yaguye',
      peakRain: 'Umunsi munini',
      logbookHeading: 'Ibipimo Byanjye Bibitswe',
      addReadingButton: 'Ongeramo igipimo',
      colDate: 'Itariki n’Isaha',
      colLocation: 'Akarere',
      colRain: 'Imvura',
      colLevel: 'Ikigero',
      colCrop: 'Igihingwa',
      colNotes: 'Icyo yabonye',
      colPhoto: 'Ifoto',
      colAction: 'Igikorwa',
      viewPhoto: 'Reba ifoto',
      noPhoto: 'Nta yo',
      emptyTitle: 'Nta bipimo urabika. Kanda + ushyiremo icya mbere.',
      logFirstReading: 'Ongeramo Igipimo cya Mbere',
    },
    advice: {
      title: 'Inama Zanjye',
      subtitle:
        'Inama zoroshye z’ubuhinzi zishingiye ku ntara, akarere, igihingwa, n’ibipimo byawe by’imvura.',
      locationBannerLabel: 'Inama kuri',
      currentSeasonLabel: 'Igihembwe turimo',
      simplifyButton: 'Sobanura mu magambo yoroshye',
      simplifyingButton: 'Biri gutegurwa...',
      simplifiedBadge: 'Imvugo yoroshye',
      resetWordingButton: 'Subira ku magambo asanzwe',
      section1Title: '1. Ibyo wahinga ubu',
      section1Subtitle: 'Ibihingwa bijyanye n’intara yawe, igihembwe, n’imvura iheruka.',
      bestWindowLabel: 'Igihe cyiza cyo gutera',
      yourCropNoteTitle: 'Ku gihingwa cyawe',
      section2Title: '2. Imvura yanjye muri iki gihembwe',
      myMonthTotalLabel: 'Imvura yanjye uku kwezi',
      provinceTypicalLabel: 'Ikigereranyo cy’intara',
      noComparisonData: 'Nta makuru yo kugereranya arahari',
      section3Title: '3. Imihindagurikire y’ikirere: ibiba n’uko twabyitwaramo',
      section3ActionsHeading: 'Ibikorwa bifatika mu murima wawe',
      section4Title: '4. Ikurikiraho iki?',
      nextTwoWeeksHeading: 'Mu byumweru 2 biri imbere',
      nextSeasonHeading: 'Mu gihembwe gitaha',
      disclaimer:
        'Izi ni inama rusange zishingiye ku bipimo byawe. Zemeze ku mujyanama w’ubuhinzi wo hafi yawe cyangwa ku Kigo cy’Igihugu gishinzwe Ubuhinzi n’Ubworozi (RAB).',
      quickToolsHeading: 'Ibikoresho by’umurima wawe',
      phraseError:
        'Inama ntizashoboye koroshywa ubu. Dore inama zisanzwe.',
    },
    pages: {
      intro: 'Murakaza neza',
      map: 'Ikarita',
      add: 'Ongeramo',
      guide: 'Igipimo',
      history: 'Amateka',
      advice: 'Inama Zanjye',
      water: 'Fata Amazi',
      diary: 'Igitabo cy’Umurima',
      impact: 'Umusaruro Wanjye',
      python: 'Kode ya Python',
      download: 'Manura porogaramu',
      settings: 'Igenamiterere',
    },
    diary: {
      title: 'Igitabo cy’Umurima Wanjye',
      subtitle: 'Bika mu ibanga itariki wateyeho, igihe wasaruriye, n’ibyo wabonye mu murima.',
      addHeading: 'Andika igikorwa cy’umurima',
      typeLabel: 'Ubwoko',
      types: {
        planting: 'Gutera',
        harvest: 'Gusarura',
        observation: 'Icyo wabonye',
      },
      notesPlaceholder: 'Urugero: Nateye ibishyimbo ku materasi yo hasi',
      saveButton: 'Bika mu Gitabo',
      entriesHeading: 'Ibyanditswe mu Gitabo',
      emptyText: 'Nta cyanditswe kirimo. Andika igikorwa cya mbere cy’ubuhinzi.',
      errCropRequired: 'Andika izina ry’igihingwa.',
      errDateRequired: 'Hitamo itariki.',
    },
    water: {
      title: 'Fata Amazi y’Imvura',
      subtitle:
        'Gereranya ingano y’amazi meza wakusanya avuye ku gisenge uku kwezi ugendeye ku bipimo byawe.',
      calculatorTitle: 'Kubara amazi yo ku gisenge',
      calculatorSubtitle: 'Bishingiye ku mvura wapimye uku kwezi n’ubunini bw’igisenge.',
      roofAreaLabel: 'Ubuso bw’igisenge',
      monthRainLabel: 'Imvura yanjye uku kwezi',
      estimatedHarvestLabel: 'Amazi ushobora gufata',
      jerrycansLabel: 'Amajerekani ya 20 L',
      tipsHeading: 'Inama zo gufata amazi meza',
      tips: [
        'Sukura imireko yo ku gisenge kandi ushyireho akayunguruzo kugira ngo amababi atinjira.',
        'Reka amazi ya mbere nyuma y’izuba ryinshi abanze atembere hasi kugira ngo igisenge gisukuke.',
        'Pfundikira neza ibigega n’amajerekani kugira ngo amazi agume ari meza kandi imibu itahagira.',
        'Koresha amazi wafashe uvomera imbuto n’akarima k’igikoni igihe habaye izuba rito.',
      ],
      formulaNote: 'Ikigereranyo gikoresha 1 mm y’imvura = 1 L kuri m² hamwe na 80% yo gufata amazi.',
    },
    impact: {
      title: 'Umusaruro n’Imikorere Yanjye',
      subtitle: 'Reba uko upima imvura buri gihe, ibyanditswe by’umurima, n’integuza z’ikirere.',
      daysLoggedLabel: 'Iminsi wapimye',
      totalRecordedLabel: 'Imvura yose hamwe',
      diaryEntriesLabel: 'Ibyanditswe mu gitabo',
      photosLoggedLabel: 'Amafoto y’igipimo',
      alertsHeading: 'Integuza z’Imvura n’Umurima',
      milestoneTitle: 'Intambwe yo gukurikirana imvura',
      milestoneReady:
        'Umurava mwiza! Wamaze gupima iminsi 7 cyangwa irenga kugira ngo umenye neza igihe cyo gutera.',
      milestoneStart:
        'Pima nibura iminsi 7 kugira ngo ugire ishusho nziza y’imvura mu murima wawe.',
    },
    imvuraAi: {
      title: 'Imvura AI',
      subtitle: 'Isubiza ibibazo ikoresheje amakuru yawe gusa',
      openButton: 'Baza Imvura AI',
      clearChat: 'Siba ikiganiro',
      welcomeMessage:
        'Muraho! Nshobora gusubiza ibibazo ku mvura yawe, ibihingwa byawe, n’uko wakwihanganira imihindagurikire y’ikirere.',
      suggestions: [
        'Nabonye imvura ingana iki muri iki cyumweru?',
        'Nahinga iki ubu?',
        'Mbese nkwiye kuvomera uyu munsi?',
        'Kuki imvura isigaye ihindagurika?',
        'Ikurikiraho nkora iki?',
      ],
      inputPlaceholder: 'Baza mu Kinyarwanda cyangwa Icyongereza...',
      send: 'Ohereza',
      micStart: 'Vuga ikibazo cyawe',
      micStop: 'Hagarika kumva',
      micUnsupported: 'Gufata amajwi ntibikora muri iyi porogaramu. Nyabuneka andika ikibazo cyawe.',
      typing: 'Imvura AI irimo gutegura igisubizo...',
      offlineError:
        'Ubu sinshobora gusubiza. Uracyashobora kongeramo ibipimo no kureba inama zawe.',
      openPagePrefix: 'Fungura',
    },
    settings: {
      title: 'Igenamiterere',
      subtitle: 'Gena aho uherereye, uko bigaragara, n’amakuru yawe bwite.',
      profileSection: 'Aho Umurima Uri n’Igihingwa',
      phoneNumberLabel: 'Nimero ya telefoni (isabwa ku bipimo rusange)',
      phoneNumberHint: 'Koresha nimero mpuzamahanga, urugero +250 7xx xxx xxx.',
      shareEmailLabel: 'Erekana na aderesi ya konti yanjye ya Google ku karita',
      contactConsentLabel:
        'Nemeye ko nimero yanjye ya telefoni na aderesi ya imeri nahisemo bigaragara hamwe n’ibipimo.',
      contactPublicWarning:
        'Abantu bose bashobora kubona amakuru yo kukugeraho ku ikarita rusange.',
      saveProfile: 'Bika amahitamo',
      profileSaved: 'Amahitamo yabitswe muri konti ya Google.',
      appearanceSection: 'Imigaragarire n’Ururimi',
      languageLabel: 'Ururimi',
      dangerSection: 'Kugenzura Amakuru Bwite',
      dangerDescription:
        'Ibipimo, umwirondoro w’umurima, igitabo n’ibiganiro bya AI bibikwa mu ibanga muri konti ya Google. Ibipimo by’imvura bigaragara ku ikarita rusange; amafoto, ibisobanuro n’andi makuru biguma ari ibanga.',
      deleteAllButton: 'Siba amakuru yanjye yose',
      confirmDeleteTitle: 'Usibe ibipimo byawe byose?',
      confirmDeleteBody:
        'Ibi bizasiba burundu ibipimo, amafoto, umwirondoro w’umurima, igitabo n’ibiganiro bya AI muri konti ya Google. Ibipimo rusange bizasibwa no ku ikarita.',
      confirmDeleteAction: 'Yego, siba byose',
      deletedConfirmation: 'Amakuru yawe yose yasibwe muri konti ya Google.',
      installSection: 'Shyira porogaramu ku gikoresho',
      installDescription:
        'Shyira Ikarita y’Imvura kuri iki gikoresho. Ikarita n’imikorere ya AI bisaba interineti.',
      installButton: 'Shyira porogaramu',
      installInstructions:
        'Kuri Android, fungura uru rubuga muri Chrome, uhitemo “Install app” mu rutonde. Kuri iPhone, muri Safari kanda “Share” uhitemo “Add to Home Screen”. Kuri mudasobwa, reba “Install” mu rutonde rwa mushakisha. Kugira ngo porogaramu ishyirweho, uru rubuga rugomba kuba rukoresha HTTPS.',
      installedLabel: 'Porogaramu yashyizwe kuri iki gikoresho.',
      installError:
        'Porogaramu ntiyatangiye gushyirwaho. Koresha urutonde rwa mushakisha yawe kugira ngo uyishyireho.',
      offlineMapsSection: 'Ububiko bw’ikarita ikoreshwa nta interineti',
      offlineMapUsage: 'Ibice by’ikarita wabitse',
      clearOfflineMaps: 'Siba ikarita wabitse',
      confirmClearOfflineMaps: 'Ushaka gusiba amakarita yose wakuruye kuri iki gikoresho?',
      confirmClearOfflineMapsButton: 'Yego, siba amakarita',
      offlineMapsCleared: 'Amakuru y’ikarita yabitswe yasibwe.',
      offlineMapClearError: 'Ntibyashobotse gusiba amakuru y’ikarita yabitswe.',
    },
    python: {
      title: 'Python, Streamlit na Folium',
      subtitle:
        'Byandikiwe abanyeshuri bo mu mashuri yisumbuye biga kubaka ikoranabuhanga ry’imvura. Soma uko bikora maze ukoreshe streamlit run app.py.',
      copyLabel: 'Koporora',
      copiedLabel: 'Byakoporowe',
      fileListLabel: 'Dosiye z’umushinga wa Python',
      fileSummaries: {
        app: 'Yubaka amapaji 3 ya Streamlit: ikarita y’u Rwanda ya Folium, ifishi yo kongeramo igipimo n’ifoto, n’imbonerahamwe y’amateka.',
        database:
          'Itegura SQLite (rain_map.db), ikongeramo ibipimo by’icyitegererezo byo mu Rwanda, ikanabika ibipimo bishya n’amafoto.',
        requirements:
          'Igaragaza porogaramu nto 4 za Python zikenewe kugira ngo Streamlit na Folium bikore.',
      },
      explanations: [
        {
          step: '01. Kubika amakuru muri SQLite (database.py)',
          body: 'SQLite ibika amakuru yawe muri dosiye imwe yitwa rain_map.db. Dukora imbonerahamwe ebyiri: gauges (ahari ibipimo by’imvura mu Rwanda) na readings (itariki, isaha, aho ifoto iri, n’imvura yapimwe muri mm). FOREIGN KEY ihuza buri gipimo n’igipimo cy’imvura nyacyo.',
        },
        {
          step: '02. Kwandika ibipimo byo mu murima (st.form)',
          body: 'Muri Streamlit, st.form ihuriza hamwe ahatoranywa igipimo, aho umubare w’imvura wandikwa, aho ifoto ishyirwa, n’itariki n’isaha. Amakuru abikwa ari uko umuhinzi akanze “Save Reading”, kugira ngo ibipimo bituzuye bitabikwa.',
        },
        {
          step: '03. Kugaragaza ibipimo ku ikarita ya Folium (folium.CircleMarker)',
          body: 'Dushyira hagati ikarita ku Rwanda kuri latitude -1.94 na longitude 29.87. Kuri buri gipimo, get_rain_color() ihitamo ubururu, icyatsi kibisi, umuhondo cyangwa umutuku bitewe na mm z’imvura. Uruziga runini rwerekana imvura nyinshi.',
        },
        {
          step: '04. Kugaragaza amateka y’imvura ku mbonerahamwe (st.bar_chart)',
          body: 'Umunyeshuri cyangwa umuhinzi ahisemo igipimo kuri paji y’amateka, database.get_gauge_history() ishaka amakuru muri SQLite ikayakurikiranya hakurikijwe itariki. Pandas iyashyira mu mbonerahamwe, naho st.bar_chart ikerekana imvura uko yagiye igwa.',
        },
      ],
    },
    drive: {
      title: 'Kubika kuri Google Drive Yawe',
      subtitle:
        'Bika mu ibanga kopi y’ibipimo byawe by’imvura n’amakuru y’umurima muri Google Drive yawe bwite.',
      signInHint:
        'Injira ukoresheje konti yawe ya Google kugira ngo ubike, wohereze CSV, cyangwa ugarure ibipimo byawe.',
      signInButton: 'Injira muri Google',
      signingIn: 'Biri kwinjira...',
      signedInAs: 'Ukoresha Google Drive nka',
      signOutButton: 'Sohoka',
      backupButton: 'Bika kuri Google Drive',
      backingUp: 'Biri kubikwa...',
      exportCsvButton: 'Ohereza CSV kuri Drive',
      exportingCsv: 'Biri koherezwa...',
      refreshButton: 'Ongera usuzume',
      filesHeading: 'Dosiye z’Ikarita y’Imvura muri Google Drive yawe',
      noFilesYet: 'Nta dosiye y’ibipimo irabikwa muri Google Drive yawe.',
      restoreButton: 'Garura',
      restoring: 'Biri kugarurwa...',
      openInDrive: 'Fungura muri Drive',
      deleteFileButton: 'Siba',
      backupCreatedMsg: 'Kopi y’ibanga yabitswe muri Google Drive yawe.',
      backupUpdatedMsg: 'Kopi yawe muri Google Drive yavuguruwe.',
      csvExportedMsg: 'Dosiye ya CSV yoherejwe muri Google Drive yawe.',
      restoredMsg: 'Ibipimo n’amakuru byagaruwe bivuye muri Google Drive.',
      deletedMsg: 'Dosiye yasibwe muri Google Drive yawe.',
      confirmOverwriteTitle: 'Usimbuze kopi iri muri Google Drive?',
      confirmOverwriteBody:
        'Ibi bizasimbuza kopi isanzwe muri Google Drive ibipimo n’amakuru biri kuri iki gikoresho ubu.',
      confirmOverwriteAction: 'Simbuza kopi',
      confirmRestoreTitle: 'Ugarure ibipimo bivuye muri Google Drive?',
      confirmRestoreBody:
        'Ibi bizasimbuza ibipimo biri kuri iki gikoresho amakuru ari muri iyi dosiye ya Google Drive.',
      confirmRestoreAction: 'Garura ibipimo',
      confirmDeleteTitle: 'Usibe dosiye muri Google Drive?',
      confirmDeleteBody:
        'Ibi bizasiba burundu iyi dosiye muri Google Drive yawe. Ntibishobora gusubizwaho.',
      confirmDeleteAction: 'Yego, siba dosiye',
      authError: 'Igihe cyo kwinjira muri Google Drive cyarangiye. Ongera winjire.',
      signInError: 'Ntibyashobotse kwinjira muri Google Drive. Ongera ugerageze.',
      loadError: 'Dosiye zo muri Google Drive ntizashoboye gufunguka. Reba interineti wongere ugerageze.',
      backupError: 'Kopi ntiyabitswe muri Google Drive. Ongera ugerageze.',
      csvError: 'Dosiye ya CSV ntiyoherejwe muri Google Drive. Ongera ugerageze.',
      actionError: 'Igikorwa cyo muri Google Drive nticyakunze. Ongera ugerageze.',
    },
    footer: {
      tagline: 'Ikarita y’Imvura · Igitabo cy’imvura cy’umuhinzi mu Rwanda',
      storageNote: 'Amakuru yawe bwite abikwa muri konti yawe ya Google',
    },
  },
};
