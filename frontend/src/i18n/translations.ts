export type AppLanguage = 'en' | 'gu' | 'hi';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
  badge: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'Default', badge: 'EN' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', badge: 'ગુ' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', badge: 'हि' },
];

export interface TranslationDictionary {
  // Common & Actions
  appName: string;
  cancel: string;
  save: string;
  saving: string;
  update: string;
  delete: string;
  edit: string;
  add: string;
  goBack: string;
  today: string;
  yesterday: string;
  jumpToToday: string;
  daysAgo: string;
  offline: string;
  selected: string;
  close: string;
  done: string;
  all: string;

  // Payment methods
  pmCash: string;
  pmUpi: string;
  pmNetBanking: string;
  pmCard: string;
  pmOther: string;

  // Language Selector
  language: string;
  selectLanguage: string;
  chooseLanguageSub: string;
  languageUpdated: string;

  // Bottom Tabs
  tabCustomers: string;
  tabSuppliers: string;
  tabParties: string;
  tabSites: string;
  tabQuickAdd: string;
  tabReports: string;
  tabProfile: string;
  partiesHeaderSub: string;
  quickEntryTitle: string;
  quickEntrySub: string;
  selectSiteOptionalLabel: string;
  noSiteSelected: string;
  clearLabel: string;
  updatedCustomerBalance: string;
  createSiteCardTitle: string;
  editSiteCardTitle: string;
  allCreatedSitesHeader: string;
  noSitesCreatedSub: string;
  reportFilterLabel: string;
  scopeAll: string;
  scopeAllCustomers: string;
  scopeCustomerWise: string;
  scopeAllSuppliers: string;
  scopeSupplierWise: string;
  scopeSiteWise: string;
  selectSupplierLabel: string;
  selectSearchSupplier: string;
  selectSupplierModalTitle: string;
  searchSupplierModalPlaceholder: string;
  noSuppliersYet: string;
  noMatchingSupplier: string;
  addNewSupplier: string;
  periodAllTime: string;
  periodAllTimeDesc: string;
  siteBillsBreakdown: string;
  selectCustomerForReport: string;
  selectSupplierForReport: string;
  selectSiteForReport: string;
  generateReport: string;
  chooseReportTypeSub: string;
  overallReportTitle: string;
  overallReportDesc: string;
  siteWiseReportTitle: string;
  siteWiseReportDesc: string;
  allSitesOption: string;
  siteAllTransactionsTitle: string;
  siteAllTransactionsDesc: string;
  particularCustomerTitle: string;
  particularCustomerDesc: string;
  particularSupplierTitle: string;
  particularSupplierDesc: string;
  selectBtn: string;
  nextBtn: string;
  backBtn: string;
  moreOptions: string;
  editPartyTitle: string;
  howMuchToTake: string;
  howMuchToGive: string;
  dateWiseSummaryTitle: string;
  gettingCol: string;
  givingCol: string;
  netCol: string;
  totalSumRow: string;
  totalNetSumLabel: string;
  noDateEntriesYet: string;
  partyUpdatedMsg: string;
  noCustomerSiteBills: string;

  // Auth
  welcomeBack: string;
  signInSubtitle: string;
  mobileNumber: string;
  enter10Digit: string;
  tenDigitPlaceholder: string;
  password: string;
  enterPassword: string;
  signingIn: string;
  loginToKhata: string;
  newToMyKhata: string;
  createBusinessAccount: string;
  createBusinessKhata: string;
  createKhataSubtitle: string;
  yourName: string;
  yourNamePlaceholder: string;
  businessShopName: string;
  businessShopPlaceholder: string;
  createPasswordPlaceholder: string;
  creatingAccount: string;
  createAccount: string;
  alreadyHaveKhata: string;
  login: string;
  errValidPhone: string;
  errPasswordMin: string;
  errUnableSignIn: string;
  errOwnerNameRequired: string;
  errBusinessNameRequired: string;
  errUnableCreateAccount: string;

  // Customers & Suppliers tabs
  customersCountSub: string;
  youWillGet: string;
  youWillGive: string;
  searchCustomerPlaceholder: string;
  loadingCustomers: string;
  noCustomersFound: string;
  tapAddCustomer: string;
  addCustomer: string;

  suppliersCountSub: string;
  totalPaidToSuppliers: string;
  activeCount: string;
  searchSupplierPlaceholder: string;
  loadingSuppliers: string;
  noSuppliersFound: string;
  tapAddSupplier: string;
  addSupplier: string;

  // PartyCard & Party Detail
  totalPaid: string;
  youllGive: string;
  youllGet: string;
  noPayments: string;
  settled: string;
  customerLabel: string;
  supplierLabel: string;
  partyLedger: string;
  loadingParty: string;
  partyNotFound: string;
  totalPaidToSupplier: string;
  noPaymentsYet: string;
  accountSettled: string;
  deletePartyTitle: string;
  deletePartyMsg: string;
  deleteEntryTitle: string;
  deleteEntryMsg: string;
  supplierDetailHint: string;
  customerDetailHint: string;
  noSupplierPayments: string;
  noTransactionsYet: string;
  youPaidBtn: string;
  youGaveBtn: string;
  youGotBtn: string;
  purchaseBtn: string;
  paymentBtn: string;
  purchaseLabel: string;
  paymentLabel: string;
  advancePaid: string;
  advancePaidToSupplier: string;
  purchaseFromSupplierNote: string;
  purchaseFromSupplierTitle: string;
  paymentToSupplierTitle: string;
  hintSupplierPurchase: string;
  hintSupplierPayment: string;
  amountAndAttachmentOptional: string;
  attachOptionalBtn: string;
  openingPurchaseOwe: string;
  openingPaymentAdvance: string;
  errSelectSupplier: string;
  savePurchase: string;
  savePayment: string;
  youPaid: string;
  youGave: string;
  youGot: string;
  paymentMadeToSupplier: string;
  creditGiven: string;
  paymentReceived: string;
  errDeleteParty: string;
  errDeleteTx: string;

  // Add Party
  supplierLedgerSub: string;
  customerLedgerSub: string;
  partyType: string;
  partyName: string;
  customerNamePlaceholder: string;
  supplierNamePlaceholder: string;
  openingPaidAmountOptional: string;
  openingBalanceOptional: string;
  openingBalanceDirection: string;
  youWillGetGave: string;
  youWillGiveGot: string;
  paymentMethod: string;
  openingDate: string;
  saveParty: string;
  errPartyNameRequired: string;
  errOpeningAmountPositive: string;
  errUnableSaveParty: string;

  // Add / Edit Transaction
  editCashbookEntry: string;
  editLedgerEntry: string;
  cashInEntry: string;
  cashOutEntry: string;
  payParty: string;
  youGaveTo: string;
  youGotFrom: string;
  dailyCashRegister: string;
  supplierPaymentSub: string;
  customerLedgerEntrySub: string;
  cashInPlus: string;
  cashOutMinus: string;
  hintSupplierPay: string;
  hintCustomerGave: string;
  hintCustomerGot: string;
  amountLabel: string;
  entryDate: string;
  detailsNoteOptional: string;
  supplierNotePlaceholder: string;
  customerNotePlaceholder: string;
  saveChanges: string;
  saveEntry: string;
  errAmountGreaterZero: string;
  errUnableSaveEntry: string;

  // Sites Tab, Add Site & Site Detail
  sitesTitle: string;
  sitesHeaderSub: string;
  sitesDropdownLabel: string;
  selectCustomerLabel: string;
  dateLabel: string;
  amountAndBillLabel: string;
  noteOptionalLabel: string;
  siteNotePlaceholder: string;
  attachBill: string;
  billAdded: string;
  siteBillsHeader: string;
  allSiteBillsHeader: string;
  manageSiteDetails: string;
  noBillsAddedYet: string;
  noBillsAddedSub: string;
  viewBillPrefix: string;
  attachmentFallback: string;
  deleteSiteBillTitle: string;
  removeSiteBillMsg: string;
  siteBillSaved: string;
  siteBillUpdated: string;
  errSelectSite: string;
  errSelectCustomer: string;
  errSelectCustomerOrSupplier: string;
  errAmountOrBill: string;
  errOpenBillFile: string;
  errDeleteSiteEntry: string;
  errUnableSaveSiteEntry: string;
  tapPlusAddFirstSite: string;
  selectSearchSite: string;
  selectSiteModalTitle: string;
  searchSitePlaceholder: string;
  noSitesYet: string;
  noMatchingSite: string;
  addNewSite: string;
  selectSearchCustomer: string;
  selectCustomerModalTitle: string;
  searchCustomerModalPlaceholder: string;
  noCustomersYet: string;
  noMatchingCustomer: string;
  addNewCustomer: string;
  updateSiteDetails: string;
  addNewBuilderSite: string;
  nameOfSite: string;
  nameOfSitePlaceholder: string;
  locationOptional: string;
  locationPlaceholder: string;
  saveSite: string;
  errNameOfSiteRequired: string;
  errUnableSaveSite: string;
  siteDetails: string;
  loadingSite: string;
  siteNotFound: string;
  builderSiteFallback: string;
  totalSiteAmount: string;
  siteNetBalance: string;
  billSingular: string;
  billPlural: string;
  noBillsRecordedYet: string;
  noBillsRecordedSub: string;
  addAmountAndBill: string;
  editSiteBill: string;
  addSiteBill: string;
  billDate: string;
  siteModalNotePlaceholder: string;
  deleteSiteTitle: string;
  deleteSiteMsg: string;
  errDeleteSite: string;

  // Reports & Charts
  reportsAndSummary: string;
  reportsHeaderSub: string;
  customerReceivable: string;
  totalPayable: string;
  exportShareReport: string;
  exportShareReportSub: string;
  pdfReport: string;
  styledStatement: string;
  csvExcel: string;
  shareableSheet: string;
  creating: string;
  viewSuppliers: string;
  builderSitesTotal: string;
  siteSingular: string;
  sitePlural: string;
  viewSites: string;
  pendingCollections: string;
  pendingPayments: string;
  allBalancesSettled: string;
  allPaymentsSettled: string;
  recentEntries: string;
  noTransactionsRecordedYet: string;
  paidPrefix: string;
  gavePrefix: string;
  gotPrefix: string;
  customerOrSupplierFallback: string;
  exportPdfModalTitle: string;
  exportCsvModalTitle: string;
  selectTimeRangeSub: string;
  periodToday: string;
  periodWeekly: string;
  periodMonthly: string;
  periodYearly: string;
  periodTodayDesc: string;
  periodWeeklyDesc: string;
  periodMonthlyDesc: string;
  periodYearlyDesc: string;
  reportReadyMsg: string;
  errExportReport: string;

  // Charts
  cashbookMonthChart: string;
  partiesMonthChart: string;
  breakdownSelectedMonth: string;
  shareTotalActivityMonth: string;
  tapMonthBarInspect: string;
  pieChart: string;
  barChart: string;
  noMonthlyEntriesYet: string;
  selectedMonth: string;
  allMonths: string;
  allMetrics: string;
  cashInLabel: string;
  cashOutLabel: string;
  receivedLabel: string;
  paidLabel: string;
  creditGivenLabel: string;
  creditShortLabel: string;
  summarySuffix: string;
  netLabel: string;
  mostActiveParties: string;
  mostActivePartiesSub: string;
  byEntries: string;
  byAmount: string;
  noFrequentPartiesYet: string;
  totalEntriesCenter: string;
  totalVolumeCenter: string;
  cashbookPaymentMethods: string;
  partiesPaymentMethods: string;
  totalPrefix: string;

  // Profile & Data Management
  profileAndSettings: string;
  profileHeaderSub: string;
  myBusinessFallback: string;
  ownerPrefix: string;
  userFallback: string;
  ownerNameLabel: string;
  businessNameLabel: string;
  enterOwnerNamePlaceholder: string;
  enterBusinessNamePlaceholder: string;
  saveBusinessProfile: string;
  errOwnerAndBusinessRequired: string;
  profileSavedOffline: string;
  errFailedUpdateProfile: string;
  zipBackupReady: string;
  errFailedCreateBackup: string;
  customersStat: string;
  suppliersStat: string;
  sitesStat: string;
  dataManagement: string;
  dataManagementSub: string;
  exportReportsTitle: string;
  exportReportsHint: string;
  exportCompleteBackupTitle: string;
  creatingZipBackup: string;
  exportCompleteBackupHint: string;
  importCsvTitle: string;
  importCsvHint: string;
  restoreBackupTitle: string;
  restoreBackupHint: string;
  tryDemoAccount: string;
  signingInDemo: string;
  loadSampleDataTitle: string;
  loadingSampleData: string;
  loadSampleDataHint: string;
  loadSampleDataConfirmTitle: string;
  loadSampleDataConfirmMsg: string;
  loadSampleDataAction: string;
  sampleDataLoadedMsg: string;
  errFailedLoadSampleData: string;
  businessTools: string;
  viewBusinessReports: string;
  addCustomerSupplier: string;
  addBuilderSite: string;
  logout: string;

  // Export, Import, Backup, Products
  exportReportsSubtitle: string;
  shareDataCsvFiles: string;
  csvOptCustomersTitle: string;
  csvOptCustomersSub: string;
  csvOptTransactionsTitle: string;
  csvOptTransactionsSub: string;
  csvOptCompleteTitle: string;
  csvOptCompleteSub: string;
  recordsCount: string;
  totalRecordsCount: string;
  viewAll: string;
  showingFirstOf: string;
  searchRecordsPlaceholder: string;
  shareCsvBtn: string;
  periodBusinessReport: string;
  generating: string;
  exportPdfBtn: string;
  exportCsvBtn: string;
  sharedDownloadedMsg: string;
  errExportFailed: string;
  errReportExportFailed: string;

  importCsvSubtitle: string;
  csvTypeStep: string;
  typeAutoDetect: string;
  typeCustomers: string;
  typeTransactions: string;
  typePayments: string;
  typeProducts: string;
  typeSites: string;
  typeSiteEntries: string;
  readingFile: string;
  selectedChooseAnother: string;
  selectCsvFileStep: string;
  csvImportSummary: string;
  successfullyImported: string;
  linkedPartiesCreated: string;
  skippedDuplicates: string;
  failedValidationErrors: string;
  previewTitle: string;
  totalRowsLbl: string;
  readyLbl: string;
  duplicatesLbl: string;
  errorsLbl: string;
  autoCreatePartiesNote: string;
  sampleRecordsTitle: string;
  validationErrorsTitle: string;
  rowPrefix: string;
  importValidRecordsBtn: string;
  nothingNewToImport: string;
  errUnsupportedCsvFile: string;
  errCouldNotReadCsv: string;
  errValidateCsvType: string;
  errImportRolledBack: string;

  backupRestoreTitle: string;
  backupRestoreSubtitle: string;
  exportCompleteBackupCardTitle: string;
  exportCompleteBackupCardSub: string;
  processing: string;
  exportCompleteBackupZipBtn: string;
  restoreBackupFromZipTitle: string;
  restoreBackupFromZipSub: string;
  selectedPickAnother: string;
  selectBackupZipBtn: string;
  restoreSummaryTitle: string;
  customersSuppliersImported: string;
  sitesImported: string;
  transactionsImported: string;
  siteBillsImported: string;
  paymentsImported: string;
  productsImported: string;
  duplicatesSkipped: string;
  validatedBackupPreview: string;
  sourceBusinessLabel: string;
  exportedLabel: string;
  siteBillsLbl: string;
  attachmentsIncluded: string;
  paymentsLbl: string;
  productsLbl: string;
  duplicatesErrorsLine: string;
  restoreRecordsBtn: string;
  allBackupRecordsExist: string;
  zipCreatedReadyMsg: string;
  errBackupExportFailed: string;
  errInvalidBackupZip: string;
  backupRestoredMsg: string;
  errRestoreRolledBack: string;

  productsCatalogTitle: string;
  productsInSqlite: string;
  skuPrefix: string;
  stockPrefix: string;
  noProductsYet: string;
  noProductsSub: string;
  editProduct: string;
  addProduct: string;
  productNameLabel: string;
  productNamePlaceholder: string;
  skuCodeLabel: string;
  skuCodePlaceholder: string;
  priceLabel: string;
  stockLabel: string;
  unitLabel: string;
  unitPlaceholder: string;
  deleteProductTitle: string;
  removeProductMsg: string;
  errProductNameRequired: string;
  errPriceMin: string;
  errStockMin: string;
  errUnableSaveProduct: string;

  // Calendar weekdays & months
  weekdaysShort: [string, string, string, string, string, string, string];
  monthsFull: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  en: {
    appName: 'MyKhata',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving...',
    update: 'Update',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    goBack: 'Go Back',
    today: 'Today',
    yesterday: 'Yesterday',
    jumpToToday: 'Jump to Today',
    daysAgo: '{count} days ago',
    offline: 'Offline',
    selected: 'Selected',
    close: 'Close',
    done: 'Done',
    all: 'All',

    pmCash: 'Cash',
    pmUpi: 'UPI',
    pmNetBanking: 'Net Banking',
    pmCard: 'Card',
    pmOther: 'Other',

    language: 'Language',
    selectLanguage: 'Select Language',
    chooseLanguageSub: 'Change app language (Default: English)',
    languageUpdated: 'Language updated.',

    tabCustomers: 'Customers',
    tabSuppliers: 'Suppliers',
    tabParties: 'Parties',
    tabSites: 'Sites',
    tabQuickAdd: 'Add',
    tabReports: 'Reports',
    tabProfile: 'Profile',
    partiesHeaderSub: '{customers} customers • {suppliers} suppliers',
    quickEntryTitle: 'Quick Entry (+)',
    quickEntrySub: 'Updates customer balance & site bill everywhere',
    selectSiteOptionalLabel: 'Select Site (Optional)',
    noSiteSelected: 'Select site (optional)...',
    clearLabel: 'Clear',
    updatedCustomerBalance: 'Saved! {name} updated balance: {balance}',
    createSiteCardTitle: 'Create Site',
    editSiteCardTitle: 'Edit Site',
    allCreatedSitesHeader: 'Created Sites ({count})',
    noSitesCreatedSub: 'Tap "+ Add New Site" below to create your first builder site.',
    reportFilterLabel: 'Report Filter',
    scopeAll: 'All',
    scopeAllCustomers: 'All Customers',
    scopeCustomerWise: 'Customer Wise',
    scopeAllSuppliers: 'All Suppliers',
    scopeSupplierWise: 'Supplier Wise',
    scopeSiteWise: 'Particular Site',
    selectSupplierLabel: 'Select Supplier',
    selectSearchSupplier: 'Select & search supplier...',
    selectSupplierModalTitle: 'Select Supplier',
    searchSupplierModalPlaceholder: 'Search supplier by name or phone...',
    noSuppliersYet: 'No suppliers added yet.',
    noMatchingSupplier: 'No matching supplier found.',
    addNewSupplier: 'Add New Supplier',
    periodAllTime: 'All Time',
    periodAllTimeDesc: 'Complete history',
    siteBillsBreakdown: 'Site Bills ({count})',
    selectCustomerForReport: 'Please select a customer to view/export report.',
    selectSupplierForReport: 'Please select a supplier to view/export report.',
    selectSiteForReport: 'Please select a site to view/export report.',
    generateReport: 'Generate Report',
    chooseReportTypeSub: 'Choose what to include in this report',
    overallReportTitle: 'Overall Report',
    overallReportDesc: 'Complete ledger & site transactions together',
    siteWiseReportTitle: 'Site-wise Report',
    siteWiseReportDesc: 'Filter & summarize transactions by site',
    allSitesOption: 'All Sites',
    siteAllTransactionsTitle: 'All Transactions (Section-wise)',
    siteAllTransactionsDesc: 'Includes all customers & suppliers in separate sections',
    particularCustomerTitle: 'Particular Customer',
    particularCustomerDesc: 'Transactions for one selected customer on this site',
    particularSupplierTitle: 'Particular Supplier',
    particularSupplierDesc: 'Transactions for one selected supplier on this site',
    selectBtn: 'Select',
    nextBtn: 'Next',
    backBtn: 'Back',
    moreOptions: 'More options',
    editPartyTitle: 'Edit Details',
    howMuchToTake: 'How Much to Take (You will get)',
    howMuchToGive: 'How Much to Give (You will give)',
    dateWiseSummaryTitle: 'Date-wise Getting & Giving Summary',
    gettingCol: 'Getting',
    givingCol: 'Giving',
    netCol: 'Net',
    totalSumRow: 'Total',
    totalNetSumLabel: 'Total Net Sum',
    noDateEntriesYet: 'No date-wise transactions found for this filter.',
    partyUpdatedMsg: 'Details updated.',
    noCustomerSiteBills: 'No bills added in Sites for this customer yet.',

    welcomeBack: 'Welcome back',
    signInSubtitle:
      'Sign in with your mobile number to manage your offline business khata.',
    mobileNumber: 'Mobile Number',
    enter10Digit: 'Enter 10-digit number',
    tenDigitPlaceholder: '10-digit mobile number',
    password: 'Password',
    enterPassword: 'Enter your password',
    signingIn: 'Signing in...',
    loginToKhata: 'Login to Khata',
    newToMyKhata: 'New to MyKhata? ',
    createBusinessAccount: 'Create Business Account',
    createBusinessKhata: 'Create Business Khata',
    createKhataSubtitle:
      'Set up your offline shop profile to start tracking customer & supplier balances.',
    yourName: 'Your Name',
    yourNamePlaceholder: 'e.g. Amit Sharma',
    businessShopName: 'Business / Shop Name',
    businessShopPlaceholder: 'e.g. Sharma General Store',
    createPasswordPlaceholder: 'Create password (min 4 chars)',
    creatingAccount: 'Creating Account...',
    createAccount: 'Create Account',
    alreadyHaveKhata: 'Already have a khata? ',
    login: 'Login',
    errValidPhone: 'Please enter a valid 10-digit mobile number.',
    errPasswordMin: 'Password must be at least 4 characters.',
    errUnableSignIn: 'Unable to sign in.',
    errOwnerNameRequired: 'Owner name is required.',
    errBusinessNameRequired: 'Business name is required.',
    errUnableCreateAccount: 'Unable to create account.',

    customersCountSub: '{count} customers • Offline SQLite',
    youWillGet: 'You will get',
    youWillGive: 'You will give',
    searchCustomerPlaceholder: 'Search customer by name or phone...',
    loadingCustomers: 'Loading customers...',
    noCustomersFound: 'No customers found',
    tapAddCustomer: 'Tap Add Customer below to record your first customer.',
    addCustomer: 'Add Customer',

    suppliersCountSub: '{count} suppliers • You Paid ledger',
    totalPaidToSuppliers: 'Total Paid to Suppliers',
    activeCount: '{count} Active',
    searchSupplierPlaceholder: 'Search supplier by name or phone...',
    loadingSuppliers: 'Loading suppliers...',
    noSuppliersFound: 'No suppliers found',
    tapAddSupplier: 'Tap Add Supplier below to track supplier payments.',
    addSupplier: 'Add Supplier',

    totalPaid: 'Total Paid',
    youllGive: "You'll Give",
    youllGet: "You'll Get",
    noPayments: 'No Payments',
    settled: 'Settled',
    customerLabel: 'Customer',
    supplierLabel: 'Supplier',
    partyLedger: 'Party Ledger',
    loadingParty: 'Loading party...',
    partyNotFound: 'Party not found.',
    totalPaidToSupplier: 'Total Paid to Supplier',
    noPaymentsYet: 'No payments yet',
    accountSettled: 'Account settled',
    deletePartyTitle: 'Delete Party',
    deletePartyMsg: 'Delete {name} and all their transactions?',
    deleteEntryTitle: 'Delete Entry',
    deleteEntryMsg: 'Remove this transaction from the ledger?',
    supplierDetailHint: 'Purchase = stock bought (You will give) • Payment = amount paid',
    customerDetailHint:
      'You Gave = credit given to customer • You Got = payment received',
    noSupplierPayments: 'No entries recorded yet. Tap PURCHASE or PAYMENT below.',
    noTransactionsYet: 'No transactions yet. Tap below to record an entry.',
    youPaidBtn: 'YOU PAID ₹',
    youGaveBtn: 'YOU GAVE ₹',
    youGotBtn: 'YOU GOT ₹',
    purchaseBtn: 'PURCHASE ₹',
    paymentBtn: 'PAYMENT ₹',
    purchaseLabel: 'Purchase',
    paymentLabel: 'Payment',
    advancePaid: 'Advance Paid',
    advancePaidToSupplier: 'Advance Paid to Supplier',
    purchaseFromSupplierNote: 'Purchase from supplier',
    purchaseFromSupplierTitle: 'Purchase from {name}',
    paymentToSupplierTitle: 'Payment to {name}',
    hintSupplierPurchase: 'Purchase from supplier -> increases "You will give".',
    hintSupplierPayment: 'Payment made to supplier -> reduces "You will give".',
    amountAndAttachmentOptional: 'Amount & Optional Attachment',
    attachOptionalBtn: 'Attach (Optional)',
    openingPurchaseOwe: 'Purchase (You will give)',
    openingPaymentAdvance: 'Payment (Advance paid)',
    errSelectSupplier: 'Please select a supplier.',
    savePurchase: 'Save Purchase',
    savePayment: 'Save Payment',
    youPaid: 'You Paid',
    youGave: 'You Gave',
    youGot: 'You Got',
    paymentMadeToSupplier: 'Payment made to supplier',
    creditGiven: 'Credit given',
    paymentReceived: 'Payment received',
    errDeleteParty: 'Failed to delete party.',
    errDeleteTx: 'Failed to delete transaction.',

    supplierLedgerSub: 'Supplier payment ledger',
    customerLedgerSub: 'Customer credit ledger',
    partyType: 'Party Type',
    partyName: 'Party Name',
    customerNamePlaceholder: 'e.g. Ramesh Kirana Store',
    supplierNamePlaceholder: 'e.g. Priya Wholesale Suppliers',
    openingPaidAmountOptional: 'Opening Paid Amount (Optional)',
    openingBalanceOptional: 'Opening Balance (Optional)',
    openingBalanceDirection: 'Opening Balance Direction',
    youWillGetGave: 'Customer owes you (You will get)',
    youWillGiveGot: 'You owe customer (You will give)',
    paymentMethod: 'Payment Method',
    openingDate: 'Opening Date',
    saveParty: 'Save Party',
    errPartyNameRequired: 'Party name is required.',
    errOpeningAmountPositive: 'Opening amount must be a valid positive number.',
    errUnableSaveParty: 'Unable to save party.',

    editCashbookEntry: 'Edit Cashbook Entry',
    editLedgerEntry: 'Edit {name} Entry',
    cashInEntry: 'Cash In Entry',
    cashOutEntry: 'Cash Out Entry',
    payParty: 'Pay {name}',
    youGaveTo: 'You Gave to {name}',
    youGotFrom: 'You Got from {name}',
    dailyCashRegister: 'Daily cash register',
    supplierPaymentSub: 'Supplier payment (You Paid)',
    customerLedgerEntrySub: 'Customer ledger entry',
    cashInPlus: 'Cash In (+)',
    cashOutMinus: 'Cash Out (-)',
    hintSupplierPay: 'Recording payment made to this supplier.',
    hintCustomerGave:
      'Credit or goods given to customer -> increases "You will get".',
    hintCustomerGot:
      'Payment received from customer -> reduces "You will get".',
    amountLabel: 'Amount',
    entryDate: 'Entry Date',
    detailsNoteOptional: 'Details / Note (Optional)',
    supplierNotePlaceholder: 'e.g. Stock bill payment, invoice #12',
    customerNotePlaceholder: 'e.g. Bill #104, groceries, advance',
    saveChanges: 'Save Changes',
    saveEntry: 'Save Entry',
    errAmountGreaterZero: 'Please enter an amount greater than 0.',
    errUnableSaveEntry: 'Unable to save entry.',

    sitesTitle: 'Sites',
    sitesHeaderSub: '{count} sites • {total} total',
    sitesDropdownLabel: 'Sites',
    selectCustomerLabel: 'Select Customer',
    dateLabel: 'Date',
    amountAndBillLabel: 'Amount & Bill Attachment',
    noteOptionalLabel: 'Note (Optional)',
    siteNotePlaceholder: 'e.g. Cement bags, sand, labour...',
    attachBill: 'Attach Bill',
    billAdded: 'Bill Added',
    siteBillsHeader: '{name} Bills ({count})',
    allSiteBillsHeader: 'All Site Bills ({count})',
    manageSiteDetails: 'Manage Site Details →',
    noBillsAddedYet: 'No bills added yet',
    noBillsAddedSub:
      'Select a site and customer above, enter date, amount, note & bill attachment, then tap Save.',
    viewBillPrefix: 'View Bill: {name}',
    attachmentFallback: 'Attachment',
    deleteSiteBillTitle: 'Delete Site Bill',
    removeSiteBillMsg: 'Remove this site bill entry?',
    siteBillSaved: 'Site bill saved.',
    siteBillUpdated: 'Site bill updated.',
    errSelectSite: 'Please select a site or tap + to add a site.',
    errSelectCustomer: 'Please select a customer.',
    errSelectCustomerOrSupplier: 'Please select a customer or supplier.',
    errAmountOrBill: 'Please enter an amount greater than 0 or attach a bill.',
    errOpenBillFile: 'Unable to open attached bill file.',
    errDeleteSiteEntry: 'Failed to delete site entry.',
    errUnableSaveSiteEntry: 'Unable to save site entry.',
    tapPlusAddFirstSite: 'Tap + to add your first site',
    selectSearchSite: 'Select & search site...',
    selectSiteModalTitle: 'Select Site',
    searchSitePlaceholder: 'Search site name or location...',
    noSitesYet: 'No sites added yet.',
    noMatchingSite: 'No matching site found.',
    addNewSite: 'Add New Site',
    selectSearchCustomer: 'Select & search customer...',
    selectCustomerModalTitle: 'Select Customer',
    searchCustomerModalPlaceholder: 'Search customer by name or phone...',
    noCustomersYet: 'No customers added yet.',
    noMatchingCustomer: 'No matching customer found.',
    addNewCustomer: 'Add New Customer',
    updateSiteDetails: 'Update site details',
    addNewBuilderSite: 'Add a new builder site',
    nameOfSite: 'Name of Site',
    nameOfSitePlaceholder: 'e.g. Green Valley Villa, Plot 14',
    locationOptional: 'Location / Address (Optional)',
    locationPlaceholder: 'e.g. Sector 12, Main Road',
    saveSite: 'Save Site',
    errNameOfSiteRequired: 'Name of site is required.',
    errUnableSaveSite: 'Unable to save site.',
    siteDetails: 'Site Details',
    loadingSite: 'Loading site...',
    siteNotFound: 'Site not found.',
    builderSiteFallback: 'Builder Site',
    totalSiteAmount: 'Total Site Amount',
    siteNetBalance: 'Site Net Balance',
    billSingular: 'Bill',
    billPlural: 'Bills',
    noBillsRecordedYet: 'No bills recorded yet',
    noBillsRecordedSub:
      'Tap Add Amount / Bill below to record expenses and attach bills for this site.',
    addAmountAndBill: 'Add Amount & Bill',
    editSiteBill: 'Edit Site Bill',
    addSiteBill: 'Add Site Bill',
    billDate: 'Bill Date',
    siteModalNotePlaceholder: 'e.g. Sand 2 tractors, labour payment',
    deleteSiteTitle: 'Delete Site',
    deleteSiteMsg: 'Delete {name} and all its bills?',
    errDeleteSite: 'Failed to delete site.',

    reportsAndSummary: 'Reports & Summary',
    reportsHeaderSub: '{count} customer & supplier entries • Offline',
    customerReceivable: 'Customer Receivable',
    totalPayable: 'Total Payable',
    exportShareReport: 'Export & Share Business Report',
    exportShareReportSub:
      'Choose Today, Weekly, Monthly, or Yearly via WhatsApp or PDF',
    pdfReport: 'PDF Report',
    styledStatement: 'Styled statement',
    csvExcel: 'CSV / Excel',
    shareableSheet: 'Shareable sheet',
    creating: 'Creating...',
    viewSuppliers: 'View Suppliers',
    builderSitesTotal: 'Builder Sites Total ({count} {unit})',
    siteSingular: 'site',
    sitePlural: 'sites',
    viewSites: 'View Sites',
    pendingCollections: 'Pending Collections ({count})',
    pendingPayments: 'Pending Payments ({count})',
    allBalancesSettled: 'All customer balances are settled.',
    allPaymentsSettled: 'All payable balances are settled.',
    recentEntries: 'Recent Customer & Supplier Entries',
    noTransactionsRecordedYet: 'No transactions recorded yet.',
    paidPrefix: 'Paid ',
    gavePrefix: 'Gave ',
    gotPrefix: 'Got ',
    customerOrSupplierFallback: 'Customer / Supplier',
    exportPdfModalTitle: 'Export PDF Report',
    exportCsvModalTitle: 'Export CSV / Excel Report',
    selectTimeRangeSub: 'Select time range to generate and share your file',
    periodToday: 'Today',
    periodWeekly: 'Weekly',
    periodMonthly: 'Monthly',
    periodYearly: 'Yearly',
    periodTodayDesc: "Today's ledger transactions",
    periodWeeklyDesc: 'Last 7 days report',
    periodMonthlyDesc: 'Current month report',
    periodYearlyDesc: 'Current year report',
    reportReadyMsg: '{period} {format} ready ({filename}).',
    errExportReport: 'Unable to export {format} report.',

    cashbookMonthChart: 'Cashbook Month-wise Chart',
    partiesMonthChart: 'Parties Month-wise Chart',
    breakdownSelectedMonth: 'Breakdown for selected month',
    shareTotalActivityMonth: 'Share of total activity by month',
    tapMonthBarInspect: 'Tap a month bar to inspect',
    pieChart: 'Pie Chart',
    barChart: 'Bar Chart',
    noMonthlyEntriesYet:
      'No monthly entries yet. Record transactions to view charts.',
    selectedMonth: 'Selected Month',
    allMonths: 'All Months',
    allMetrics: 'All Metrics',
    cashInLabel: 'Cash In',
    cashOutLabel: 'Cash Out',
    receivedLabel: 'Received',
    paidLabel: 'Paid',
    creditGivenLabel: 'Credit Given',
    creditShortLabel: 'Credit',
    summarySuffix: '{month} Summary',
    netLabel: 'Net',
    mostActiveParties: 'Most Active Parties',
    mostActivePartiesSub: 'Parties you transact with most frequently',
    byEntries: 'By Entries',
    byAmount: 'By Amount',
    noFrequentPartiesYet:
      'Record transactions with parties to see your most active customers & suppliers.',
    totalEntriesCenter: 'Total Entries',
    totalVolumeCenter: 'Total Volume',
    cashbookPaymentMethods: 'Cashbook Payment Methods',
    partiesPaymentMethods: 'Parties Payment Methods',
    totalPrefix: 'Total: {amount}',

    profileAndSettings: 'Profile & Settings',
    profileHeaderSub: 'Offline SQLite storage • Data Management',
    myBusinessFallback: 'My Business',
    ownerPrefix: 'Owner: {name}',
    userFallback: 'User',
    ownerNameLabel: 'Owner Name',
    businessNameLabel: 'Business Name',
    enterOwnerNamePlaceholder: 'Enter owner name',
    enterBusinessNamePlaceholder: 'Enter business name',
    saveBusinessProfile: 'Save Business Profile',
    errOwnerAndBusinessRequired: 'Owner name and business name are required.',
    profileSavedOffline: 'Business profile saved offline.',
    errFailedUpdateProfile: 'Failed to update profile.',
    zipBackupReady: 'Complete ZIP backup ready ({filename}).',
    errFailedCreateBackup: 'Failed to create ZIP backup.',
    customersStat: 'Customers',
    suppliersStat: 'Suppliers',
    sitesStat: 'Sites',
    dataManagement: 'Data Management',
    dataManagementSub:
      'Offline SQLite export, WhatsApp CSV sharing, and full ZIP backup',
    exportReportsTitle: 'Export Reports',
    exportReportsHint:
      'Share Customers, Suppliers & Transactions CSV via WhatsApp',
    exportCompleteBackupTitle: 'Export Complete Backup',
    creatingZipBackup: 'Creating ZIP Backup...',
    exportCompleteBackupHint:
      'Save or share full account ZIP (manifest + all CSVs, no passwords)',
    importCsvTitle: 'Import CSV',
    importCsvHint: 'Preview, validate & transfer CSV from Downloads or WhatsApp',
    restoreBackupTitle: 'Restore Backup',
    restoreBackupHint: 'Validate & restore a ZIP backup into this account safely',
    tryDemoAccount: 'Try Demo Account (3+ Months Data)',
    signingInDemo: 'Loading Demo Account...',
    loadSampleDataTitle: 'Load Sample Dummy Data',
    loadingSampleData: 'Loading Sample Data...',
    loadSampleDataHint: 'Add customers, suppliers, sites & 3+ months of entries',
    loadSampleDataConfirmTitle: 'Load 3+ Months Dummy Data',
    loadSampleDataConfirmMsg:
      'Add 8 customers, 6 suppliers, 6 builder sites, products & 3+ months of transactions (21+ days/month) into this account?',
    loadSampleDataAction: 'Load Data',
    sampleDataLoadedMsg:
      'Loaded {customers} customers, {suppliers} suppliers, {sites} sites & {transactions} transactions ({months} months).',
    errFailedLoadSampleData: 'Unable to load sample dummy data.',
    businessTools: 'Business Tools',
    viewBusinessReports: 'View Business Reports',
    addCustomerSupplier: 'Add Customer / Supplier',
    addBuilderSite: 'Add Builder Site',
    logout: 'Logout',

    exportReportsSubtitle: 'Share real CSV or PDF files via WhatsApp, Gmail & more',
    shareDataCsvFiles: 'Share Data CSV Files',
    csvOptCustomersTitle: 'Customers & Suppliers CSV',
    csvOptCustomersSub:
      'Export customer & supplier names, phones, types & balances',
    csvOptTransactionsTitle: 'Transactions CSV',
    csvOptTransactionsSub:
      'Export all credit/payment entries with customer links & methods',
    csvOptCompleteTitle: 'Complete Account Data CSV',
    csvOptCompleteSub: 'Export summary, customers, suppliers & transactions',
    recordsCount: '{count} records',
    totalRecordsCount: '{count} total records',
    viewAll: 'View All',
    showingFirstOf: 'Showing first {shown} of {total}',
    searchRecordsPlaceholder: 'Search by name, date, site or note...',
    shareCsvBtn: 'Share CSV',
    periodBusinessReport: 'Period Business Report (PDF / CSV)',
    generating: 'Generating...',
    exportPdfBtn: 'Export PDF',
    exportCsvBtn: 'Export CSV',
    sharedDownloadedMsg: 'Shared / downloaded {filename}',
    errExportFailed: 'Export failed.',
    errReportExportFailed: 'Report export failed.',

    importCsvSubtitle: 'Preview, validate & transfer from Downloads or WhatsApp',
    csvTypeStep: '1. CSV Type',
    typeAutoDetect: 'Auto Detect',
    typeCustomers: 'Customers',
    typeTransactions: 'Transactions',
    typePayments: 'Payments',
    typeProducts: 'Products',
    typeSites: 'Sites',
    typeSiteEntries: 'Site Bills',
    readingFile: 'Reading File...',
    selectedChooseAnother: 'Selected: {name} (Choose Another)',
    selectCsvFileStep: '2. Select CSV File',
    csvImportSummary: 'CSV Import Summary',
    successfullyImported: 'Successfully imported: {count}',
    linkedPartiesCreated: 'Linked parties created: {count}',
    skippedDuplicates: 'Skipped (duplicates): {count}',
    failedValidationErrors: 'Failed (validation errors): {count}',
    previewTitle: 'Preview ({type})',
    totalRowsLbl: 'Total Rows',
    readyLbl: 'Ready',
    duplicatesLbl: 'Duplicates',
    errorsLbl: 'Errors',
    autoCreatePartiesNote:
      '{count} missing customer/supplier record(s) will be created automatically to preserve transaction relationships.',
    sampleRecordsTitle: 'Sample records to import:',
    validationErrorsTitle: 'Validation errors (first {count}):',
    rowPrefix: 'Row {num}: {msg}',
    importValidRecordsBtn: 'Import {count} Valid Record(s)',
    nothingNewToImport: 'Nothing New to Import',
    errUnsupportedCsvFile: 'Unsupported file "{name}". Please select a .csv file.',
    errCouldNotReadCsv: 'Could not read the selected CSV file.',
    errValidateCsvType: 'Unable to validate the selected CSV with this type.',
    errImportRolledBack:
      'Import failed and all SQLite changes were rolled back.',

    backupRestoreTitle: 'Backup & Restore',
    backupRestoreSubtitle: 'ZIP archive with CSVs & manifest (no passwords)',
    exportCompleteBackupCardTitle: 'Export Complete Account Backup',
    exportCompleteBackupCardSub:
      'Packages {parties} customers & suppliers, {sites} sites, {transactions} transactions, and {siteEntries} site bills into a single ZIP file with manifest.json.',
    processing: 'Processing...',
    exportCompleteBackupZipBtn: 'Export Complete Backup (.zip)',
    restoreBackupFromZipTitle: 'Restore Backup from ZIP',
    restoreBackupFromZipSub:
      'Select a MyKhata ZIP backup from Downloads, WhatsApp, or device storage. Validation runs before restoring inside an atomic SQLite transaction.',
    selectedPickAnother: 'Selected: {name} (Pick Another)',
    selectBackupZipBtn: 'Select Backup ZIP File',
    restoreSummaryTitle: 'Restore Summary',
    customersSuppliersImported: 'Customers/Suppliers imported: {count}',
    sitesImported: 'Sites imported: {count}',
    transactionsImported: 'Transactions imported: {count}',
    siteBillsImported: 'Site bills imported: {count}',
    paymentsImported: 'Payments imported: {count}',
    productsImported: 'Products imported: {count}',
    duplicatesSkipped: 'Duplicates skipped: {count}',
    validatedBackupPreview: 'Validated Backup Preview',
    sourceBusinessLabel: 'Source Business: {business} ({owner})',
    exportedLabel: 'Exported: {date}',
    siteBillsLbl: 'Site Bills',
    attachmentsIncluded: 'Bundled bill attachments: {count}',
    paymentsLbl: 'Payments',
    productsLbl: 'Products',
    duplicatesErrorsLine: 'Duplicates to skip: {dups} • Validation errors: {errs}',
    restoreRecordsBtn: 'Restore {count} Record(s)',
    allBackupRecordsExist: 'All Backup Records Already Exist',
    zipCreatedReadyMsg:
      'ZIP backup created & ready to share ({filename}). Passwords and secrets are excluded.',
    errBackupExportFailed: 'Backup export failed.',
    errInvalidBackupZip: 'Invalid or corrupted backup ZIP.',
    backupRestoredMsg: 'Backup restored atomically into SQLite.',
    errRestoreRolledBack: 'Restore failed and was rolled back cleanly.',

    productsCatalogTitle: 'Products Catalog',
    productsInSqlite: '{count} items in SQLite',
    skuPrefix: 'SKU: {sku} • ',
    stockPrefix: 'Stock: {stock} {unit}',
    noProductsYet: 'No products yet',
    noProductsSub:
      'Tap Add above to store products offline and include them in CSV exports and backups.',
    editProduct: 'Edit Product',
    addProduct: 'Add Product',
    productNameLabel: 'Product Name',
    productNamePlaceholder: 'e.g. Basmati Rice 5kg',
    skuCodeLabel: 'SKU / Code (Optional)',
    skuCodePlaceholder: 'e.g. RICE-05',
    priceLabel: 'Price',
    stockLabel: 'Stock',
    unitLabel: 'Unit',
    unitPlaceholder: 'pcs / kg / box',
    deleteProductTitle: 'Delete Product',
    removeProductMsg: 'Remove "{name}"?',
    errProductNameRequired: 'Product name is required.',
    errPriceMin: 'Price must be 0 or greater.',
    errStockMin: 'Stock must be 0 or greater.',
    errUnableSaveProduct: 'Unable to save product.',

    weekdaysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    monthsFull: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
  },

  gu: {
    appName: 'MyKhata',
    cancel: 'રદ કરો',
    save: 'સેવ કરો',
    saving: 'સેવ થઈ રહ્યું છે...',
    update: 'અપડેટ કરો',
    delete: 'કાઢી નાખો',
    edit: 'ફેરફાર કરો',
    add: 'ઉમેરો',
    goBack: 'પાછા જાઓ',
    today: 'આજે',
    yesterday: 'ગઈકાલે',
    jumpToToday: 'આજ પર જાઓ',
    daysAgo: '{count} દિવસ પહેલાં',
    offline: 'ઓફલાઇન',
    selected: 'પસંદ કરેલ',
    close: 'બંધ કરો',
    done: 'પૂર્ણ',
    all: 'બધું',

    pmCash: 'રોકડ',
    pmUpi: 'UPI',
    pmNetBanking: 'નેટ બેન્કિંગ',
    pmCard: 'કાર્ડ',
    pmOther: 'અન્ય',

    language: 'ભાષા',
    selectLanguage: 'ભાષા પસંદ કરો',
    chooseLanguageSub: 'એપ/વેબસાઇટની ભાષા બદલો (ડિફૉલ્ટ: English)',
    languageUpdated: 'ભાષા બદલાઈ ગઈ છે.',

    tabCustomers: 'ગ્રાહકો',
    tabSuppliers: 'સપ્લાયર્સ',
    tabParties: 'પાર્ટીઓ',
    tabSites: 'સાઇટ્સ',
    tabQuickAdd: 'ઉમેરો',
    tabReports: 'રિપોર્ટ્સ',
    tabProfile: 'પ્રોફાઇલ',
    partiesHeaderSub: '{customers} ગ્રાહકો • {suppliers} સપ્લાયર્સ',
    quickEntryTitle: 'નવી એન્ટ્રી (+)',
    quickEntrySub: 'ગ્રાહકનું બેલેન્સ અને સાઇટ બિલ દરેક જગ્યાએ અપડેટ થશે',
    selectSiteOptionalLabel: 'સાઇટ પસંદ કરો (વૈકલ્પિક)',
    noSiteSelected: 'સાઇટ પસંદ કરો (વૈકલ્પિક)...',
    clearLabel: 'હટાવો',
    updatedCustomerBalance: 'સેવ થયું! {name} નું નવું બેલેન્સ: {balance}',
    createSiteCardTitle: 'નવી સાઇટ બનાવો',
    editSiteCardTitle: 'સાઇટ સુધારો',
    allCreatedSitesHeader: 'બનાવેલી સાઇટ્સ ({count})',
    noSitesCreatedSub: 'તમારી પહેલી સાઇટ બનાવવા નીચે "+ નવી સાઇટ ઉમેરો" દબાવો.',
    reportFilterLabel: 'રિપોર્ટ ફિલ્ટર',
    scopeAll: 'બધું (All)',
    scopeAllCustomers: 'બધા ગ્રાહકો',
    scopeCustomerWise: 'ગ્રાહક મુજબ',
    scopeAllSuppliers: 'બધા સપ્લાયર્સ',
    scopeSupplierWise: 'સપ્લાયર મુજબ',
    scopeSiteWise: 'ચોક્કસ સાઇટ',
    selectSupplierLabel: 'સપ્લાયર પસંદ કરો',
    selectSearchSupplier: 'સપ્લાયર પસંદ કરો અને શોધો...',
    selectSupplierModalTitle: 'સપ્લાયર પસંદ કરો',
    searchSupplierModalPlaceholder: 'નામ અથવા ફોનથી સપ્લાયર શોધો...',
    noSuppliersYet: 'હજી કોઈ સપ્લાયર ઉમેર્યો નથી.',
    noMatchingSupplier: 'કોઈ સપ્લાયર મળ્યો નથી.',
    addNewSupplier: 'નવો સપ્લાયર ઉમેરો',
    periodAllTime: 'સંપૂર્ણ સમય',
    periodAllTimeDesc: 'સંપૂર્ણ ઇતિહાસ',
    siteBillsBreakdown: 'સાઇટ બિલ ({count})',
    selectCustomerForReport: 'રિપોર્ટ જોવા/એક્સપોર્ટ કરવા ગ્રાહક પસંદ કરો.',
    selectSupplierForReport: 'રિપોર્ટ જોવા/એક્સપોર્ટ કરવા સપ્લાયર પસંદ કરો.',
    selectSiteForReport: 'રિપોર્ટ જોવા/એક્સપોર્ટ કરવા સાઇટ પસંદ કરો.',
    generateReport: 'રિપોર્ટ બનાવો',
    chooseReportTypeSub: 'રિપોર્ટમાં શું સામેલ કરવું તે પસંદ કરો',
    overallReportTitle: 'સંપૂર્ણ રિપોર્ટ (ઓવરઓલ)',
    overallReportDesc: 'તમામ ખાતા અને સાઇટના વ્યવહારો એકસાથે',
    siteWiseReportTitle: 'સાઇટ મુજબ રિપોર્ટ',
    siteWiseReportDesc: 'સાઇટ પ્રમાણે વ્યવહારો અને સારાંશ જુઓ',
    allSitesOption: 'બધી સાઇટ્સ',
    siteAllTransactionsTitle: 'તમામ વ્યવહારો (વિભાગ મુજબ)',
    siteAllTransactionsDesc: 'બધા ગ્રાહકો અને સપ્લાયર્સ અલગ વિભાગમાં સામેલ',
    particularCustomerTitle: 'ચોક્કસ ગ્રાહક',
    particularCustomerDesc: 'આ સાઇટ પર પસંદ કરેલા એક ગ્રાહકના વ્યવહારો',
    particularSupplierTitle: 'ચોક્કસ સપ્લાયર',
    particularSupplierDesc: 'આ સાઇટ પર પસંદ કરેલા એક સપ્લાયરના વ્યવહારો',
    selectBtn: 'પસંદ કરો',
    nextBtn: 'આગળ',
    backBtn: 'પાછા',
    moreOptions: 'વધુ વિકલ્પો',
    editPartyTitle: 'વિગતો સુધારો',
    howMuchToTake: 'લેવાના (તમને મળશે)',
    howMuchToGive: 'આપવાના (તમે આપશો)',
    dateWiseSummaryTitle: 'તારીખ મુજબ આવક અને જાવકનો સારાંશ',
    gettingCol: 'મળેલ',
    givingCol: 'આપેલ',
    netCol: 'ચોખ્ખો',
    totalSumRow: 'કુલ સરવાળો',
    totalNetSumLabel: 'કુલ ચોખ્ખો સરવાળો',
    noDateEntriesYet: 'આ ફિલ્ટર માટે કોઈ તારીખ મુજબ વ્યવહાર નથી.',
    partyUpdatedMsg: 'વિગતો અપડેટ થઈ ગઈ.',
    noCustomerSiteBills: 'આ ગ્રાહક માટે સાઇટ્સમાં હજી કોઈ બિલ ઉમેરાયું નથી.',

    welcomeBack: 'ફરી સ્વાગત છે',
    signInSubtitle:
      'તમારા ઓફલાઇન બિઝનેસ ખાતાને મેનેજ કરવા માટે મોબાઇલ નંબરથી સાઇન ઇન કરો.',
    mobileNumber: 'મોબાઇલ નંબર',
    enter10Digit: '10-અંકનો નંબર નાખો',
    tenDigitPlaceholder: '10-અંકનો મોબાઇલ નંબર',
    password: 'પાસવર્ડ',
    enterPassword: 'તમારો પાસવર્ડ નાખો',
    signingIn: 'સાઇન ઇન થઈ રહ્યું છે...',
    loginToKhata: 'ખાતામાં લોગિન કરો',
    newToMyKhata: 'MyKhata પર નવા છો? ',
    createBusinessAccount: 'બિઝનેસ એકાઉન્ટ બનાવો',
    createBusinessKhata: 'બિઝનેસ ખાતું બનાવો',
    createKhataSubtitle:
      'ગ્રાહકો અને સપ્લાયર્સનો હિસાબ રાખવા માટે તમારી દુકાનની પ્રોફાઇલ સેટ કરો.',
    yourName: 'તમારું નામ',
    yourNamePlaceholder: 'દા.ત. અમિત પટેલ',
    businessShopName: 'બિઝનેસ / દુકાનનું નામ',
    businessShopPlaceholder: 'દા.ત. પટેલ જનરલ સ્ટોર',
    createPasswordPlaceholder: 'પાસવર્ડ બનાવો (ઓછામાં ઓછા 4 અક્ષર)',
    creatingAccount: 'એકાઉન્ટ બની રહ્યું છે...',
    createAccount: 'એકાઉન્ટ બનાવો',
    alreadyHaveKhata: 'પહેલાથી ખાતું છે? ',
    login: 'લોગિન',
    errValidPhone: 'કૃપા કરીને માન્ય 10-અંકનો મોબાઇલ નંબર નાખો.',
    errPasswordMin: 'પાસવર્ડ ઓછામાં ઓછો 4 અક્ષરનો હોવો જોઈએ.',
    errUnableSignIn: 'સાઇન ઇન થઈ શક્યું નહીં.',
    errOwnerNameRequired: 'માલિકનું નામ જરૂરી છે.',
    errBusinessNameRequired: 'બિઝનેસનું નામ જરૂરી છે.',
    errUnableCreateAccount: 'એકાઉન્ટ બનાવી શકાયું નહીં.',

    customersCountSub: '{count} ગ્રાહકો • ઓફલાઇન SQLite',
    youWillGet: 'તમને મળશે',
    youWillGive: 'તમે આપશો',
    searchCustomerPlaceholder: 'નામ અથવા ફોનથી ગ્રાહક શોધો...',
    loadingCustomers: 'ગ્રાહકો લોડ થઈ રહ્યા છે...',
    noCustomersFound: 'કોઈ ગ્રાહક મળ્યો નથી',
    tapAddCustomer: 'તમારો પહેલો ગ્રાહક ઉમેરવા નીચે ગ્રાહક ઉમેરો પર ટૅપ કરો.',
    addCustomer: 'ગ્રાહક ઉમેરો',

    suppliersCountSub: '{count} સપ્લાયર્સ • તમે ચૂકવેલ ખાતું',
    totalPaidToSuppliers: 'સપ્લાયર્સને કુલ ચૂકવેલ',
    activeCount: '{count} સક્રિય',
    searchSupplierPlaceholder: 'નામ અથવા ફોનથી સપ્લાયર શોધો...',
    loadingSuppliers: 'સપ્લાયર્સ લોડ થઈ રહ્યા છે...',
    noSuppliersFound: 'કોઈ સપ્લાયર મળ્યો નથી',
    tapAddSupplier: 'સપ્લાયર ચુકવણી ટ્રૅક કરવા નીચે સપ્લાયર ઉમેરો પર ટૅપ કરો.',
    addSupplier: 'સપ્લાયર ઉમેરો',

    totalPaid: 'કુલ ચૂકવ્યા',
    youllGive: 'તમે આપશો',
    youllGet: 'તમને મળશે',
    noPayments: 'કોઈ ચુકવણી નથી',
    settled: 'હિસાબ પૂરો',
    customerLabel: 'ગ્રાહક',
    supplierLabel: 'સપ્લાયર',
    partyLedger: 'પાર્ટી ખાતું',
    loadingParty: 'પાર્ટી લોડ થઈ રહી છે...',
    partyNotFound: 'પાર્ટી મળી નથી.',
    totalPaidToSupplier: 'સપ્લાયરને કુલ ચૂકવ્યા',
    noPaymentsYet: 'હજી સુધી કોઈ ચુકવણી નથી',
    accountSettled: 'હિસાબ પૂરો થયો',
    deletePartyTitle: 'પાર્ટી કાઢી નાખો',
    deletePartyMsg: '{name} અને તેમના તમામ વ્યવહારો કાઢી નાખવા છે?',
    deleteEntryTitle: 'એન્ટ્રી કાઢી નાખો',
    deleteEntryMsg: 'આ વ્યવહાર ખાતામાંથી કાઢી નાખવો છે?',
    supplierDetailHint: 'ખરીદી = માલ ખરીદ્યો (તમે આપશો) • ચુકવણી = રકમ ચૂકવી',
    customerDetailHint: 'તમે આપ્યા = ઉધાર આપ્યું • તમને મળ્યા = રકમ મળી',
    noSupplierPayments: 'હજી કોઈ એન્ટ્રી નથી. નીચે ખરીદી અથવા ચુકવણી દબાવો.',
    noTransactionsYet: 'હજી કોઈ વ્યવહાર નથી. એન્ટ્રી ઉમેરવા નીચે ટૅપ કરો.',
    youPaidBtn: 'તમે ચૂકવ્યા ₹',
    youGaveBtn: 'તમે આપ્યા ₹',
    youGotBtn: 'તમને મળ્યા ₹',
    purchaseBtn: 'ખરીદી ₹',
    paymentBtn: 'ચુકવણી ₹',
    purchaseLabel: 'ખરીદી',
    paymentLabel: 'ચુકવણી',
    advancePaid: 'એડવાન્સ ચૂકવ્યા',
    advancePaidToSupplier: 'સપ્લાયરને એડવાન્સ ચૂકવેલ',
    purchaseFromSupplierNote: 'સપ્લાયર પાસેથી ખરીદી',
    purchaseFromSupplierTitle: '{name} પાસેથી ખરીદી',
    paymentToSupplierTitle: '{name} ને ચુકવણી',
    hintSupplierPurchase: 'સપ્લાયર પાસેથી ખરીદી -> "તમે આપશો" વધશે.',
    hintSupplierPayment: 'સપ્લાયરને ચુકવણી -> "તમે આપશો" ઘટશે.',
    amountAndAttachmentOptional: 'રકમ અને વૈકલ્પિક ફાઇલ',
    attachOptionalBtn: 'જોડો (વૈકલ્પિક)',
    openingPurchaseOwe: 'ખરીદી (તમે આપશો)',
    openingPaymentAdvance: 'ચુકવણી (એડવાન્સ)',
    errSelectSupplier: 'કૃપા કરીને સપ્લાયર પસંદ કરો.',
    savePurchase: 'ખરીદી સેવ કરો',
    savePayment: 'ચુકવણી સેવ કરો',
    youPaid: 'તમે ચૂકવ્યા',
    youGave: 'તમે આપ્યા',
    youGot: 'તમને મળ્યા',
    paymentMadeToSupplier: 'સપ્લાયરને ચુકવણી કરી',
    creditGiven: 'ઉધાર આપ્યા',
    paymentReceived: 'ચુકવણી મળી',
    errDeleteParty: 'પાર્ટી કાઢી શકાઈ નહીં.',
    errDeleteTx: 'વ્યવહાર કાઢી શકાયો નહીં.',

    supplierLedgerSub: 'સપ્લાયર ચુકવણી ખાતું',
    customerLedgerSub: 'ગ્રાહક ઉધાર ખાતું',
    partyType: 'પાર્ટીનો પ્રકાર',
    partyName: 'પાર્ટીનું નામ',
    customerNamePlaceholder: 'દા.ત. રમેશ કિરાણા સ્ટોર',
    supplierNamePlaceholder: 'દા.ત. પ્રિયા હોલસેલ સપ્લાયર્સ',
    openingPaidAmountOptional: 'શરૂઆતની ચૂકવેલ રકમ (વૈકલ્પિક)',
    openingBalanceOptional: 'શરૂઆતનું બેલેન્સ (વૈકલ્પિક)',
    openingBalanceDirection: 'શરૂઆતની બાકીની દિશા',
    youWillGetGave: 'ગ્રાહક પાસેથી લેવાના (તમને મળશે)',
    youWillGiveGot: 'ગ્રાહકને આપવાના (તમે આપશો)',
    paymentMethod: 'ચુકવણીની રીત',
    openingDate: 'શરૂઆતની તારીખ',
    saveParty: 'પાર્ટી સેવ કરો',
    errPartyNameRequired: 'પાર્ટીનું નામ જરૂરી છે.',
    errOpeningAmountPositive: 'શરૂઆતની રકમ માન્ય ધન સંખ્યા હોવી જોઈએ.',
    errUnableSaveParty: 'પાર્ટી સેવ થઈ શકી નહીં.',

    editCashbookEntry: 'કેશબુક એન્ટ્રી સુધારો',
    editLedgerEntry: '{name} એન્ટ્રી સુધારો',
    cashInEntry: 'કેશ ઇન એન્ટ્રી',
    cashOutEntry: 'કેશ આઉટ એન્ટ્રી',
    payParty: '{name} ને ચૂકવો',
    youGaveTo: '{name} ને તમે આપ્યા',
    youGotFrom: '{name} પાસેથી તમને મળ્યા',
    dailyCashRegister: 'દૈનિક રોકડ નોંધ',
    supplierPaymentSub: 'સપ્લાયર ચુકવણી (તમે ચૂકવ્યા)',
    customerLedgerEntrySub: 'ગ્રાહક ખાતાની એન્ટ્રી',
    cashInPlus: 'રોકડ આવી (+)',
    cashOutMinus: 'રોકડ ગઈ (-)',
    hintSupplierPay: 'આ સપ્લાયરને કરેલી ચુકવણી નોંધાઈ રહી છે.',
    hintCustomerGave: 'ગ્રાહકને ઉધાર આપ્યું -> "તમને મળશે" વધશે.',
    hintCustomerGot: 'ગ્રાહક પાસેથી રકમ મળી -> "તમને મળશે" ઘટશે.',
    amountLabel: 'રકમ',
    entryDate: 'એન્ટ્રીની તારીખ',
    detailsNoteOptional: 'વિગત / નોંધ (વૈકલ્પિક)',
    supplierNotePlaceholder: 'દા.ત. માલનું બિલ, ઇન્વોઇસ #12',
    customerNotePlaceholder: 'દા.ત. બિલ #104, કરિયાણું, એડવાન્સ',
    saveChanges: 'ફેરફાર સેવ કરો',
    saveEntry: 'એન્ટ્રી સેવ કરો',
    errAmountGreaterZero: 'કૃપા કરીને 0 કરતાં વધારે રકમ નાખો.',
    errUnableSaveEntry: 'એન્ટ્રી સેવ થઈ શકી નહીં.',

    sitesTitle: 'સાઇટ્સ',
    sitesHeaderSub: '{count} સાઇટ્સ • કુલ {total}',
    sitesDropdownLabel: 'સાઇટ્સ',
    selectCustomerLabel: 'ગ્રાહક પસંદ કરો',
    dateLabel: 'તારીખ',
    amountAndBillLabel: 'રકમ અને બિલ જોડાણ',
    noteOptionalLabel: 'નોંધ (વૈકલ્પિક)',
    siteNotePlaceholder: 'દા.ત. સિમેન્ટ થેલી, રેતી, મજૂરી...',
    attachBill: 'બિલ જોડો',
    billAdded: 'બિલ ઉમેરાયું',
    siteBillsHeader: '{name} બિલ ({count})',
    allSiteBillsHeader: 'તમામ સાઇટ બિલ ({count})',
    manageSiteDetails: 'સાઇટની વિગતો જુઓ →',
    noBillsAddedYet: 'હજી કોઈ બિલ ઉમેરાયું નથી',
    noBillsAddedSub:
      'ઉપર સાઇટ અને ગ્રાહક પસંદ કરો, તારીખ, રકમ, નોંધ અને બિલ ઉમેરો પછી સેવ દબાવો.',
    viewBillPrefix: 'બિલ જુઓ: {name}',
    attachmentFallback: 'ફાઇલ',
    deleteSiteBillTitle: 'સાઇટ બિલ કાઢી નાખો',
    removeSiteBillMsg: 'આ સાઇટ બિલ એન્ટ્રી કાઢી નાખવી છે?',
    siteBillSaved: 'સાઇટ બિલ સેવ થઈ ગયું.',
    siteBillUpdated: 'સાઇટ બિલ અપડેટ થઈ ગયું.',
    errSelectSite: 'કૃપા કરીને સાઇટ પસંદ કરો અથવા ઉમેરવા + દબાવો.',
    errSelectCustomer: 'કૃપા કરીને ગ્રાહક પસંદ કરો.',
    errSelectCustomerOrSupplier: 'કૃપા કરીને ગ્રાહક અથવા સપ્લાયર પસંદ કરો.',
    errAmountOrBill: 'કૃપા કરીને 0 કરતાં વધુ રકમ નાખો અથવા બિલ જોડો.',
    errOpenBillFile: 'જોડેલું બિલ ફાઇલ ખૂલી શકી નહીં.',
    errDeleteSiteEntry: 'સાઇટ એન્ટ્રી કાઢી શકાઈ નહીં.',
    errUnableSaveSiteEntry: 'સાઇટ એન્ટ્રી સેવ થઈ શકી નહીં.',
    tapPlusAddFirstSite: 'તમારી પહેલી સાઇટ ઉમેરવા + દબાવો',
    selectSearchSite: 'સાઇટ પસંદ કરો અને શોધો...',
    selectSiteModalTitle: 'સાઇટ પસંદ કરો',
    searchSitePlaceholder: 'સાઇટનું નામ અથવા સરનામું શોધો...',
    noSitesYet: 'હજી કોઈ સાઇટ ઉમેરી નથી.',
    noMatchingSite: 'કોઈ સાઇટ મળી નથી.',
    addNewSite: 'નવી સાઇટ ઉમેરો',
    selectSearchCustomer: 'ગ્રાહક પસંદ કરો અને શોધો...',
    selectCustomerModalTitle: 'ગ્રાહક પસંદ કરો',
    searchCustomerModalPlaceholder: 'નામ અથવા ફોનથી ગ્રાહક શોધો...',
    noCustomersYet: 'હજી કોઈ ગ્રાહક ઉમેર્યો નથી.',
    noMatchingCustomer: 'કોઈ ગ્રાહક મળ્યો નથી.',
    addNewCustomer: 'નવો ગ્રાહક ઉમેરો',
    updateSiteDetails: 'સાઇટની વિગત અપડેટ કરો',
    addNewBuilderSite: 'નવી બિલ્ડર સાઇટ ઉમેરો',
    nameOfSite: 'સાઇટનું નામ',
    nameOfSitePlaceholder: 'દા.ત. ગ્રીન વેલી વિલા, પ્લોટ 14',
    locationOptional: 'સ્થળ / સરનામું (વૈકલ્પિક)',
    locationPlaceholder: 'દા.ત. સેક્ટર 12, મેઇન રોડ',
    saveSite: 'સાઇટ સેવ કરો',
    errNameOfSiteRequired: 'સાઇટનું નામ જરૂરી છે.',
    errUnableSaveSite: 'સાઇટ સેવ થઈ શકી નહીં.',
    siteDetails: 'સાઇટની વિગતો',
    loadingSite: 'સાઇટ લોડ થઈ રહી છે...',
    siteNotFound: 'સાઇટ મળી નથી.',
    builderSiteFallback: 'બિલ્ડર સાઇટ',
    totalSiteAmount: 'સાઇટની કુલ રકમ',
    siteNetBalance: 'સાઇટ નેટ બેલેન્સ',
    billSingular: 'બિલ',
    billPlural: 'બિલ',
    noBillsRecordedYet: 'હજી કોઈ બિલ નોંધાયું નથી',
    noBillsRecordedSub:
      'આ સાઇટ માટે ખર્ચ અને બિલ ઉમેરવા નીચે રકમ અને બિલ ઉમેરો દબાવો.',
    addAmountAndBill: 'રકમ અને બિલ ઉમેરો',
    editSiteBill: 'સાઇટ બિલ સુધારો',
    addSiteBill: 'સાઇટ બિલ ઉમેરો',
    billDate: 'બિલની તારીખ',
    siteModalNotePlaceholder: 'દા.ત. રેતી 2 ટ્રેક્ટર, મજૂરી ચુકવણી',
    deleteSiteTitle: 'સાઇટ કાઢી નાખો',
    deleteSiteMsg: '{name} અને તેના તમામ બિલ કાઢી નાખવા છે?',
    errDeleteSite: 'સાઇટ કાઢી શકાઈ નહીં.',

    reportsAndSummary: 'રિપોર્ટ્સ અને સારાંશ',
    reportsHeaderSub: '{count} ગ્રાહક અને સપ્લાયર એન્ટ્રી • ઓફલાઇન',
    customerReceivable: 'ગ્રાહકો પાસેથી લેવાના',
    totalPayable: 'કુલ ચૂકવવાના',
    exportShareReport: 'બિઝનેસ રિપોર્ટ એક્સપોર્ટ અને શેર કરો',
    exportShareReportSub:
      'વોટ્સએપ અથવા PDF માટે આજનો, સાપ્તાહિક, માસિક કે વાર્ષિક રિપોર્ટ પસંદ કરો',
    pdfReport: 'PDF રિપોર્ટ',
    styledStatement: 'ફોર્મેટેડ સ્ટેટમેન્ટ',
    csvExcel: 'CSV / Excel',
    shareableSheet: 'શેર કરી શકાય તેવી શીટ',
    creating: 'બની રહ્યું છે...',
    viewSuppliers: 'સપ્લાયર્સ જુઓ',
    builderSitesTotal: 'બિલ્ડર સાઇટ્સ કુલ ({count} {unit})',
    siteSingular: 'સાઇટ',
    sitePlural: 'સાઇટ્સ',
    viewSites: 'સાઇટ્સ જુઓ',
    pendingCollections: 'બાકી વસૂલાત ({count})',
    pendingPayments: 'બાકી ચૂકવણી ({count})',
    allBalancesSettled: 'તમામ ગ્રાહકોનો હિસાબ પૂરો થઈ ગયો છે.',
    allPaymentsSettled: 'તમામ ચૂકવવાના હિસાબ પૂરા થઈ ગયા છે.',
    recentEntries: 'તાજેતરની ગ્રાહક અને સપ્લાયર એન્ટ્રી',
    noTransactionsRecordedYet: 'હજી સુધી કોઈ વ્યવહાર નોંધાયો નથી.',
    paidPrefix: 'ચૂકવ્યા ',
    gavePrefix: 'આપ્યા ',
    gotPrefix: 'મળ્યા ',
    customerOrSupplierFallback: 'ગ્રાહક / સપ્લાયર',
    exportPdfModalTitle: 'PDF રિપોર્ટ એક્સપોર્ટ કરો',
    exportCsvModalTitle: 'CSV / Excel રિપોર્ટ એક્સપોર્ટ કરો',
    selectTimeRangeSub: 'ફાઇલ બનાવવા અને શેર કરવા સમયગાળો પસંદ કરો',
    periodToday: 'આજે',
    periodWeekly: 'સાપ્તાહિક',
    periodMonthly: 'માસિક',
    periodYearly: 'વાર્ષિક',
    periodTodayDesc: 'આજના વ્યવહારો',
    periodWeeklyDesc: 'છેલ્લા 7 દિવસનો રિપોર્ટ',
    periodMonthlyDesc: 'ચાલુ મહિનાનો રિપોર્ટ',
    periodYearlyDesc: 'ચાલુ વર્ષનો રિપોર્ટ',
    reportReadyMsg: '{period} {format} તૈયાર છે ({filename}).',
    errExportReport: '{format} રિપોર્ટ એક્સપોર્ટ થઈ શક્યો નહીં.',

    cashbookMonthChart: 'કેશબુક મહિનાવાર ચાર્ટ',
    partiesMonthChart: 'પાર્ટીઓનો મહિનાવાર ચાર્ટ',
    breakdownSelectedMonth: 'પસંદ કરેલા મહિનાની વિગત',
    shareTotalActivityMonth: 'મહિના પ્રમાણે કુલ વ્યવહારનો હિસ્સો',
    tapMonthBarInspect: 'જોવા માટે મહિનાના બાર પર ટૅપ કરો',
    pieChart: 'પાઈ ચાર્ટ',
    barChart: 'બાર ચાર્ટ',
    noMonthlyEntriesYet:
      'હજી કોઈ માસિક એન્ટ્રી નથી. ચાર્ટ જોવા વ્યવહારો નોંધો.',
    selectedMonth: 'પસંદ કરેલ મહિનો',
    allMonths: 'બધા મહિના',
    allMetrics: 'બધી વિગતો',
    cashInLabel: 'રોકડ આવી',
    cashOutLabel: 'રોકડ ગઈ',
    receivedLabel: 'મળેલ',
    paidLabel: 'ચૂકવેલ',
    creditGivenLabel: 'ઉધાર આપેલ',
    creditShortLabel: 'ઉધાર',
    summarySuffix: '{month} સારાંશ',
    netLabel: 'ચોખ્ખો',
    mostActiveParties: 'સૌથી વધુ સક્રિય પાર્ટીઓ',
    mostActivePartiesSub: 'જેમની સાથે તમે વારંવાર વ્યવહાર કરો છો',
    byEntries: 'એન્ટ્રી પ્રમાણે',
    byAmount: 'રકમ પ્રમાણે',
    noFrequentPartiesYet:
      'સૌથી વધુ સક્રિય ગ્રાહકો અને સપ્લાયર્સ જોવા વ્યવહારો નોંધો.',
    totalEntriesCenter: 'કુલ એન્ટ્રી',
    totalVolumeCenter: 'કુલ રકમ',
    cashbookPaymentMethods: 'કેશબુક ચુકવણીની રીતો',
    partiesPaymentMethods: 'પાર્ટી ચુકવણીની રીતો',
    totalPrefix: 'કુલ: {amount}',

    profileAndSettings: 'પ્રોફાઇલ અને સેટિંગ્સ',
    profileHeaderSub: 'ઓફલાઇન SQLite સ્ટોરેજ • ડેટા મેનેજમેન્ટ',
    myBusinessFallback: 'મારો બિઝનેસ',
    ownerPrefix: 'માલિક: {name}',
    userFallback: 'વપરાશકર્તા',
    ownerNameLabel: 'માલિકનું નામ',
    businessNameLabel: 'બિઝનેસનું નામ',
    enterOwnerNamePlaceholder: 'માલિકનું નામ નાખો',
    enterBusinessNamePlaceholder: 'બિઝનેસનું નામ નાખો',
    saveBusinessProfile: 'બિઝનેસ પ્રોફાઇલ સેવ કરો',
    errOwnerAndBusinessRequired: 'માલિક અને બિઝનેસનું નામ જરૂરી છે.',
    profileSavedOffline: 'બિઝનેસ પ્રોફાઇલ ઓફલાઇન સેવ થઈ ગઈ.',
    errFailedUpdateProfile: 'પ્રોફાઇલ અપડેટ થઈ શકી નહીં.',
    zipBackupReady: 'સંપૂર્ણ ZIP બેકઅપ તૈયાર છે ({filename}).',
    errFailedCreateBackup: 'ZIP બેકઅપ બનાવી શકાયો નહીં.',
    customersStat: 'ગ્રાહકો',
    suppliersStat: 'સપ્લાયર્સ',
    sitesStat: 'સાઇટ્સ',
    dataManagement: 'ડેટા મેનેજમેન્ટ',
    dataManagementSub:
      'ઓફલાઇન SQLite એક્સપોર્ટ, WhatsApp CSV શેરિંગ અને સંપૂર્ણ ZIP બેકઅપ',
    exportReportsTitle: 'રિપોર્ટ્સ એક્સપોર્ટ કરો',
    exportReportsHint:
      'ગ્રાહકો, સપ્લાયર્સ અને વ્યવહારોની CSV WhatsApp પર શેર કરો',
    exportCompleteBackupTitle: 'સંપૂર્ણ બેકઅપ એક્સપોર્ટ કરો',
    creatingZipBackup: 'ZIP બેકઅપ બની રહ્યું છે...',
    exportCompleteBackupHint:
      'સંપૂર્ણ એકાઉન્ટ ZIP સેવ અથવા શેર કરો (પાસવર્ડ વગર)',
    importCsvTitle: 'CSV ઇમ્પોર્ટ કરો',
    importCsvHint: 'Downloads કે WhatsApp માંથી CSV ચકાસીને ઉમેરો',
    restoreBackupTitle: 'બેકઅપ રિસ્ટોર કરો',
    restoreBackupHint: 'આ એકાઉન્ટમાં ZIP બેકઅપ સુરક્ષિત રીતે રિસ્ટોર કરો',
    tryDemoAccount: 'ડેમો એકાઉન્ટ અજમાવો (3+ મહિનાનો ડેટા)',
    signingInDemo: 'ડેમો એકાઉન્ટ લોડ થઈ રહ્યું છે...',
    loadSampleDataTitle: 'સેમ્પલ ડમી ડેટા લોડ કરો',
    loadingSampleData: 'સેમ્પલ ડેટા લોડ થઈ રહ્યો છે...',
    loadSampleDataHint: 'ગ્રાહકો, સપ્લાયર્સ, સાઇટ્સ અને 3+ મહિનાની એન્ટ્રી ઉમેરો',
    loadSampleDataConfirmTitle: '3+ મહિનાનો ડમી ડેટા લોડ કરો',
    loadSampleDataConfirmMsg:
      'શું આ એકાઉન્ટમાં 8 ગ્રાહકો, 6 સપ્લાયર્સ, 6 સાઇટ્સ, પ્રોડક્ટ્સ અને 3+ મહિનાના વ્યવહારો (મહિને 21+ દિવસ) ઉમેરવા છે?',
    loadSampleDataAction: 'ડેટા લોડ કરો',
    sampleDataLoadedMsg:
      '{customers} ગ્રાહકો, {suppliers} સપ્લાયર્સ, {sites} સાઇટ્સ અને {transactions} વ્યવહારો ({months} મહિના) લોડ થયા.',
    errFailedLoadSampleData: 'સેમ્પલ ડમી ડેટા લોડ થઈ શક્યો નહીં.',
    businessTools: 'બિઝનેસ ટૂલ્સ',
    viewBusinessReports: 'બિઝનેસ રિપોર્ટ્સ જુઓ',
    addCustomerSupplier: 'ગ્રાહક / સપ્લાયર ઉમેરો',
    addBuilderSite: 'બિલ્ડર સાઇટ ઉમેરો',
    logout: 'લોગઆઉટ',

    exportReportsSubtitle: 'WhatsApp, Gmail દ્વારા અસલી CSV કે PDF શેર કરો',
    shareDataCsvFiles: 'ડેટા CSV ફાઇલ્સ શેર કરો',
    csvOptCustomersTitle: 'ગ્રાહકો અને સપ્લાયર્સ CSV',
    csvOptCustomersSub: 'નામ, ફોન, પ્રકાર અને બેલેન્સ એક્સપોર્ટ કરો',
    csvOptTransactionsTitle: 'વ્યવહારો CSV',
    csvOptTransactionsSub: 'તમામ ઉધાર/ચુકવણી એન્ટ્રી અને રીતો એક્સપોર્ટ કરો',
    csvOptCompleteTitle: 'સંપૂર્ણ એકાઉન્ટ ડેટા CSV',
    csvOptCompleteSub: 'સારાંશ, ગ્રાહકો, સપ્લાયર્સ અને વ્યવહારો એક્સપોર્ટ કરો',
    recordsCount: '{count} રેકોર્ડ',
    totalRecordsCount: 'કુલ {count} રેકોર્ડ',
    viewAll: 'બધું જુઓ',
    showingFirstOf: '{total} માંથી પ્રથમ {shown}',
    searchRecordsPlaceholder: 'નામ, તારીખ, સાઇટ અથવા નોંધ દ્વારા શોધો...',
    shareCsvBtn: 'CSV શેર કરો',
    periodBusinessReport: 'સમયગાળાનો બિઝનેસ રિપોર્ટ (PDF / CSV)',
    generating: 'બની રહ્યું છે...',
    exportPdfBtn: 'PDF એક્સપોર્ટ',
    exportCsvBtn: 'CSV એક્સપોર્ટ',
    sharedDownloadedMsg: '{filename} શેર / ડાઉનલોડ થયું',
    errExportFailed: 'એક્સપોર્ટ નિષ્ફળ ગયું.',
    errReportExportFailed: 'રિપોર્ટ એક્સપોર્ટ નિષ્ફળ ગયું.',

    importCsvSubtitle: 'Downloads કે WhatsApp માંથી CSV પ્રિવ્યૂ અને ટ્રાન્સફર કરો',
    csvTypeStep: '1. CSV પ્રકાર',
    typeAutoDetect: 'ઓટો ડિટેક્ટ',
    typeCustomers: 'ગ્રાહકો',
    typeTransactions: 'વ્યવહારો',
    typePayments: 'ચુકવણીઓ',
    typeProducts: 'પ્રોડક્ટ્સ',
    typeSites: 'સાઇટ્સ',
    typeSiteEntries: 'સાઇટ બિલ',
    readingFile: 'ફાઇલ વંચાઈ રહી છે...',
    selectedChooseAnother: 'પસંદ કરેલ: {name} (બીજી પસંદ કરો)',
    selectCsvFileStep: '2. CSV ફાઇલ પસંદ કરો',
    csvImportSummary: 'CSV ઇમ્પોર્ટ સારાંશ',
    successfullyImported: 'સફળતાપૂર્વક ઇમ્પોર્ટ થયા: {count}',
    linkedPartiesCreated: 'જોડાયેલી પાર્ટી બની: {count}',
    skippedDuplicates: 'છોડી દીધેલ (ડુપ્લિકેટ): {count}',
    failedValidationErrors: 'નિષ્ફળ (ભૂલો): {count}',
    previewTitle: 'પ્રિવ્યૂ ({type})',
    totalRowsLbl: 'કુલ લાઇન',
    readyLbl: 'તૈયાર',
    duplicatesLbl: 'ડુપ્લિકેટ',
    errorsLbl: 'ભૂલો',
    autoCreatePartiesNote:
      'વ્યવહારના સંબંધો જાળવવા માટે {count} ખૂટતા ગ્રાહક/સપ્લાયર આપોઆપ બનાવવામાં આવશે.',
    sampleRecordsTitle: 'ઇમ્પોર્ટ કરવાના નમૂના રેકોર્ડ:',
    validationErrorsTitle: 'ચકાસણીની ભૂલો (પ્રથમ {count}):',
    rowPrefix: 'લાઇન {num}: {msg}',
    importValidRecordsBtn: '{count} માન્ય રેકોર્ડ ઇમ્પોર્ટ કરો',
    nothingNewToImport: 'ઇમ્પોર્ટ કરવા માટે કંઈ નવું નથી',
    errUnsupportedCsvFile: 'અમાન્ય ફાઇલ "{name}". કૃપા કરીને .csv ફાઇલ પસંદ કરો.',
    errCouldNotReadCsv: 'પસંદ કરેલી CSV ફાઇલ વાંચી શકાઈ નહીં.',
    errValidateCsvType: 'આ પ્રકાર સાથે CSV ચકાસી શકાયું નહીં.',
    errImportRolledBack: 'ઇમ્પોર્ટ નિષ્ફળ ગયું અને ફેરફારો પાછા ખેંચાયા.',

    backupRestoreTitle: 'બેકઅપ અને રિસ્ટોર',
    backupRestoreSubtitle: 'CSVs અને મેનિફેસ્ટ સાથે ZIP ફાઇલ (પાસવર્ડ વગર)',
    exportCompleteBackupCardTitle: 'સંપૂર્ણ એકાઉન્ટ બેકઅપ એક્સપોર્ટ કરો',
    exportCompleteBackupCardSub:
      '{parties} ગ્રાહકો-સપ્લાયર્સ, {sites} સાઇટ્સ, {transactions} વ્યવહારો અને {siteEntries} સાઇટ બિલને એક ZIP ફાઇલમાં પેક કરે છે.',
    processing: 'પ્રક્રિયા ચાલુ છે...',
    exportCompleteBackupZipBtn: 'સંપૂર્ણ બેકઅપ એક્સપોર્ટ (.zip)',
    restoreBackupFromZipTitle: 'ZIP માંથી બેકઅપ રિસ્ટોર કરો',
    restoreBackupFromZipSub:
      'Downloads અથવા WhatsApp માંથી MyKhata ZIP બેકઅપ પસંદ કરો. SQLite માં સુરક્ષિત રીતે રિસ્ટોર થશે.',
    selectedPickAnother: 'પસંદ કરેલ: {name} (બીજી પસંદ કરો)',
    selectBackupZipBtn: 'બેકઅપ ZIP ફાઇલ પસંદ કરો',
    restoreSummaryTitle: 'રિસ્ટોર સારાંશ',
    customersSuppliersImported: 'ગ્રાહકો/સપ્લાયર્સ ઇમ્પોર્ટ થયા: {count}',
    sitesImported: 'સાઇટ્સ ઇમ્પોર્ટ થઈ: {count}',
    transactionsImported: 'વ્યવહારો ઇમ્પોર્ટ થયા: {count}',
    siteBillsImported: 'સાઇટ બિલ ઇમ્પોર્ટ થયા: {count}',
    paymentsImported: 'ચુકવણીઓ ઇમ્પોર્ટ થઈ: {count}',
    productsImported: 'પ્રોડક્ટ્સ ઇમ્પોર્ટ થયા: {count}',
    duplicatesSkipped: 'ડુપ્લિકેટ છોડ્યા: {count}',
    validatedBackupPreview: 'ચકાસેલ બેકઅપ પ્રિવ્યૂ',
    sourceBusinessLabel: 'મૂળ બિઝનેસ: {business} ({owner})',
    exportedLabel: 'એક્સપોર્ટ તારીખ: {date}',
    siteBillsLbl: 'સાઇટ બિલ',
    attachmentsIncluded: 'સાથેના બિલ એટેચમેન્ટ: {count}',
    paymentsLbl: 'ચુકવણીઓ',
    productsLbl: 'પ્રોડક્ટ્સ',
    duplicatesErrorsLine: 'છોડવાના ડુપ્લિકેટ: {dups} • ભૂલો: {errs}',
    restoreRecordsBtn: '{count} રેકોર્ડ રિસ્ટોર કરો',
    allBackupRecordsExist: 'બધા બેકઅપ રેકોર્ડ પહેલેથી જ છે',
    zipCreatedReadyMsg:
      'ZIP બેકઅપ બની ગયું છે ({filename}). પાસવર્ડ સુરક્ષિત રીતે બાકાત રાખ્યા છે.',
    errBackupExportFailed: 'બેકઅપ એક્સપોર્ટ નિષ્ફળ ગયું.',
    errInvalidBackupZip: 'અમાન્ય અથવા ક્ષતિગ્રસ્ત બેકઅપ ZIP.',
    backupRestoredMsg: 'બેકઅપ SQLite માં સુરક્ષિત રીતે રિસ્ટોર થઈ ગયું.',
    errRestoreRolledBack: 'રિસ્ટોર નિષ્ફળ ગયું અને પાછું ખેંચાયું.',

    productsCatalogTitle: 'પ્રોડક્ટ્સ સૂચિ',
    productsInSqlite: 'SQLite માં {count} વસ્તુઓ',
    skuPrefix: 'SKU: {sku} • ',
    stockPrefix: 'સ્ટોક: {stock} {unit}',
    noProductsYet: 'હજી કોઈ પ્રોડક્ટ નથી',
    noProductsSub:
      'ઓફલાઇન પ્રોડક્ટ્સ સેવ કરવા ઉપર ઉમેરો પર ટૅપ કરો.',
    editProduct: 'પ્રોડક્ટ સુધારો',
    addProduct: 'પ્રોડક્ટ ઉમેરો',
    productNameLabel: 'પ્રોડક્ટનું નામ',
    productNamePlaceholder: 'દા.ત. બાસમતી ચોખા 5kg',
    skuCodeLabel: 'SKU / કોડ (વૈકલ્પિક)',
    skuCodePlaceholder: 'દા.ત. RICE-05',
    priceLabel: 'કિંમત',
    stockLabel: 'સ્ટોક',
    unitLabel: 'એકમ',
    unitPlaceholder: 'નંગ / કિગ્રા / બોક્સ',
    deleteProductTitle: 'પ્રોડક્ટ કાઢી નાખો',
    removeProductMsg: '"{name}" ને કાઢી નાખવું છે?',
    errProductNameRequired: 'પ્રોડક્ટનું નામ જરૂરી છે.',
    errPriceMin: 'કિંમત 0 કે તેથી વધુ હોવી જોઈએ.',
    errStockMin: 'સ્ટોક 0 કે તેથી વધુ હોવો જોઈએ.',
    errUnableSaveProduct: 'પ્રોડક્ટ સેવ થઈ શક્યું નહીં.',

    weekdaysShort: ['ર', 'સો', 'મં', 'બુ', 'ગુ', 'શુ', 'શ'],
    monthsFull: [
      'જાન્યુઆરી',
      'ફેબ્રુઆરી',
      'માર્ચ',
      'એપ્રિલ',
      'મે',
      'જૂન',
      'જુલાઈ',
      'ઓગસ્ટ',
      'સપ્ટેમ્બર',
      'ઓક્ટોબર',
      'નવેમ્બર',
      'ડિસેમ્બર',
    ],
  },

  hi: {
    appName: 'MyKhata',
    cancel: 'रद्द करें',
    save: 'सेव करें',
    saving: 'सेव हो रहा है...',
    update: 'अपडेट करें',
    delete: 'हटाएं',
    edit: 'बदलें',
    add: 'जोड़ें',
    goBack: 'वापस जाएं',
    today: 'आज',
    yesterday: 'कल',
    jumpToToday: 'आज पर जाएं',
    daysAgo: '{count} दिन पहले',
    offline: 'ऑफ़लाइन',
    selected: 'चयनित',
    close: 'बंद करें',
    done: 'हो गया',
    all: 'सभी',

    pmCash: 'नकद',
    pmUpi: 'UPI',
    pmNetBanking: 'नेट बैंकिंग',
    pmCard: 'कार्ड',
    pmOther: 'अन्य',

    language: 'भाषा',
    selectLanguage: 'भाषा चुनें',
    chooseLanguageSub: 'ऐप/वेबसाइट की भाषा बदलें (डिफ़ॉल्ट: English)',
    languageUpdated: 'भाषा अपडेट हो गई है।',

    tabCustomers: 'ग्राहक',
    tabSuppliers: 'सप्लायर',
    tabParties: 'पार्टियां',
    tabSites: 'साइट्स',
    tabQuickAdd: 'जोड़ें',
    tabReports: 'रिपोर्ट्स',
    tabProfile: 'प्रोफ़ाइल',
    partiesHeaderSub: '{customers} ग्राहक • {suppliers} सप्लायर',
    quickEntryTitle: 'नई एंट्री (+)',
    quickEntrySub: 'ग्राहक का बैलेंस और साइट बिल हर जगह अपडेट होगा',
    selectSiteOptionalLabel: 'साइट चुनें (वैकल्पिक)',
    noSiteSelected: 'साइट चुनें (वैकल्पिक)...',
    clearLabel: 'हटाएं',
    updatedCustomerBalance: 'सेव हो गया! {name} का नया बैलेंस: {balance}',
    createSiteCardTitle: 'नई साइट बनाएं',
    editSiteCardTitle: 'साइट बदलें',
    allCreatedSitesHeader: 'बनाई गई साइट्स ({count})',
    noSitesCreatedSub: 'अपनी पहली साइट बनाने के लिए नीचे "+ नई साइट जोड़ें" दबाएं।',
    reportFilterLabel: 'रिपोर्ट फ़िल्टर',
    scopeAll: 'सभी (All)',
    scopeAllCustomers: 'सभी ग्राहक',
    scopeCustomerWise: 'ग्राहक के अनुसार',
    scopeAllSuppliers: 'सभी सप्लायर',
    scopeSupplierWise: 'सप्लायर के अनुसार',
    scopeSiteWise: 'किसी एक साइट का',
    selectSupplierLabel: 'सप्लायर चुनें',
    selectSearchSupplier: 'सप्लायर चुनें और खोजें...',
    selectSupplierModalTitle: 'सप्लायर चुनें',
    searchSupplierModalPlaceholder: 'नाम या फोन से सप्लायर खोजें...',
    noSuppliersYet: 'अभी कोई सप्लायर नहीं जोड़ा गया है।',
    noMatchingSupplier: 'कोई मेल खाता सप्लायर नहीं मिला।',
    addNewSupplier: 'नया सप्लायर जोड़ें',
    periodAllTime: 'पूरा समय',
    periodAllTimeDesc: 'पूरा इतिहास',
    siteBillsBreakdown: 'साइट बिल ({count})',
    selectCustomerForReport: 'रिपोर्ट देखने/एक्सपोर्ट करने के लिए ग्राहक चुनें।',
    selectSupplierForReport: 'रिपोर्ट देखने/एक्सपोर्ट करने के लिए सप्लायर चुनें।',
    selectSiteForReport: 'रिपोर्ट देखने/एक्सपोर्ट करने के लिए साइट चुनें।',
    generateReport: 'रिपोर्ट बनाएं',
    chooseReportTypeSub: 'रिपोर्ट में क्या शामिल करना है चुनें',
    overallReportTitle: 'ओवरऑल रिपोर्ट',
    overallReportDesc: 'सभी खाता और साइट लेन-देन एक साथ',
    siteWiseReportTitle: 'साइट-वार रिपोर्ट',
    siteWiseReportDesc: 'साइट के अनुसार लेन-देन और सारांश देखें',
    allSitesOption: 'सभी साइट्स',
    siteAllTransactionsTitle: 'सभी लेन-देन (सेक्शन-वार)',
    siteAllTransactionsDesc: 'सभी ग्राहक और सप्लायर अलग-अलग सेक्शन में शामिल',
    particularCustomerTitle: 'विशेष ग्राहक',
    particularCustomerDesc: 'इस साइट पर चुने गए एक ग्राहक के लेन-देन',
    particularSupplierTitle: 'विशेष सप्लायर',
    particularSupplierDesc: 'इस साइट पर चुने गए एक सप्लायर के लेन-देन',
    selectBtn: 'चुनें',
    nextBtn: 'आगे',
    backBtn: 'पीछे',
    moreOptions: 'अधिक विकल्प',
    editPartyTitle: 'विवरण बदलें',
    howMuchToTake: 'लेना है (आपको मिलेंगे)',
    howMuchToGive: 'देना है (आप देंगे)',
    dateWiseSummaryTitle: 'तारीख अनुसार लेन-देन सारांश',
    gettingCol: 'मिला',
    givingCol: 'दिया',
    netCol: 'नेट',
    totalSumRow: 'कुल योग',
    totalNetSumLabel: 'कुल नेट योग',
    noDateEntriesYet: 'इस फ़िल्टर के लिए कोई तारीख-वार लेन-देन नहीं मिला।',
    partyUpdatedMsg: 'विवरण अपडेट हो गया।',
    noCustomerSiteBills: 'इस ग्राहक के लिए साइट्स में अभी कोई बिल नहीं जोड़ा गया है।',

    welcomeBack: 'वापसी पर स्वागत है',
    signInSubtitle:
      'अपना ऑफ़लाइन बिज़नेस खाता मैनेज करने के लिए मोबाइल नंबर से साइन इन करें।',
    mobileNumber: 'मोबाइल नंबर',
    enter10Digit: '10 अंकों का नंबर दर्ज करें',
    tenDigitPlaceholder: '10 अंकों का मोबाइल नंबर',
    password: 'पासवर्ड',
    enterPassword: 'अपना पासवर्ड दर्ज करें',
    signingIn: 'साइन इन हो रहा है...',
    loginToKhata: 'खाते में लॉगिन करें',
    newToMyKhata: 'MyKhata पर नए हैं? ',
    createBusinessAccount: 'बिज़नेस अकाउंट बनाएं',
    createBusinessKhata: 'बिज़नेस खाता बनाएं',
    createKhataSubtitle:
      'ग्राहकों और सप्लायरों का हिसाब रखने के लिए अपनी दुकान की प्रोफ़ाइल सेट करें।',
    yourName: 'आपका नाम',
    yourNamePlaceholder: 'जैसे अमित शर्मा',
    businessShopName: 'बिज़नेस / दुकान का नाम',
    businessShopPlaceholder: 'जैसे शर्मा जनरल स्टोर',
    createPasswordPlaceholder: 'पासवर्ड बनाएं (कम से कम 4 अक्षर)',
    creatingAccount: 'अकाउंट बन रहा है...',
    createAccount: 'अकाउंट बनाएं',
    alreadyHaveKhata: 'पहले से खाता है? ',
    login: 'लॉगिन',
    errValidPhone: 'कृपया एक मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।',
    errPasswordMin: 'पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।',
    errUnableSignIn: 'साइन इन नहीं हो सका।',
    errOwnerNameRequired: 'मालिक का नाम आवश्यक है।',
    errBusinessNameRequired: 'बिज़नेस का नाम आवश्यक है।',
    errUnableCreateAccount: 'अकाउंट नहीं बन सका।',

    customersCountSub: '{count} ग्राहक • ऑफ़लाइन SQLite',
    youWillGet: 'आपको मिलेंगे',
    youWillGive: 'आप देंगे',
    searchCustomerPlaceholder: 'नाम या फोन से ग्राहक खोजें...',
    loadingCustomers: 'ग्राहक लोड हो रहे हैं...',
    noCustomersFound: 'कोई ग्राहक नहीं मिला',
    tapAddCustomer: 'अपना पहला ग्राहक जोड़ने के लिए नीचे ग्राहक जोड़ें पर टैप करें।',
    addCustomer: 'ग्राहक जोड़ें',

    suppliersCountSub: '{count} सप्लायर • आपने भुगतान किया खाता',
    totalPaidToSuppliers: 'सप्लायर को कुल भुगतान',
    activeCount: '{count} सक्रिय',
    searchSupplierPlaceholder: 'नाम या फोन से सप्लायर खोजें...',
    loadingSuppliers: 'सप्लायर लोड हो रहे हैं...',
    noSuppliersFound: 'कोई सप्लायर नहीं मिला',
    tapAddSupplier: 'सप्लायर भुगतान ट्रैक करने के लिए नीचे सप्लायर जोड़ें पर टैप करें।',
    addSupplier: 'सप्लायर जोड़ें',

    totalPaid: 'कुल भुगतान',
    youllGive: 'आप देंगे',
    youllGet: 'आपको मिलेंगे',
    noPayments: 'कोई भुगतान नहीं',
    settled: 'हिसाब पूरा',
    customerLabel: 'ग्राहक',
    supplierLabel: 'सप्लायर',
    partyLedger: 'पार्टी खाता',
    loadingParty: 'पार्टी लोड हो रही है...',
    partyNotFound: 'पार्टी नहीं मिली।',
    totalPaidToSupplier: 'सप्लायर को कुल भुगतान',
    noPaymentsYet: 'अभी तक कोई भुगतान नहीं',
    accountSettled: 'हिसाब पूरा हो गया',
    deletePartyTitle: 'पार्टी हटाएं',
    deletePartyMsg: 'क्या {name} और उनके सभी लेन-देन हटाना चाहते हैं?',
    deleteEntryTitle: 'एंट्री हटाएं',
    deleteEntryMsg: 'क्या यह लेन-देन खाते से हटाना चाहते हैं?',
    supplierDetailHint: 'खरीद = माल खरीदा (आप देंगे) • भुगतान = राशि चुकाई',
    customerDetailHint: 'आपने दिए = ग्राहक को उधार • आपको मिले = भुगतान प्राप्त',
    noSupplierPayments: 'अभी कोई एंट्री नहीं है। नीचे खरीद या भुगतान दबाएं।',
    noTransactionsYet: 'अभी कोई लेन-देन नहीं है। एंट्री जोड़ने के लिए नीचे टैप करें।',
    youPaidBtn: 'आपने चुकाए ₹',
    youGaveBtn: 'आपने दिए ₹',
    youGotBtn: 'आपको मिले ₹',
    purchaseBtn: 'खरीद ₹',
    paymentBtn: 'भुगतान ₹',
    purchaseLabel: 'खरीद',
    paymentLabel: 'भुगतान',
    advancePaid: 'एडवांस भुगतान',
    advancePaidToSupplier: 'सप्लायर को एडवांस भुगतान',
    purchaseFromSupplierNote: 'सप्लायर से खरीद',
    purchaseFromSupplierTitle: '{name} से खरीद',
    paymentToSupplierTitle: '{name} को भुगतान',
    hintSupplierPurchase: 'सप्लायर से खरीद -> "आप देंगे" बढ़ेगा।',
    hintSupplierPayment: 'सप्लायर को भुगतान -> "आप देंगे" घटेगा।',
    amountAndAttachmentOptional: 'राशि और वैकल्पिक अटैचमेंट',
    attachOptionalBtn: 'जोड़ें (वैकल्पिक)',
    openingPurchaseOwe: 'खरीद (आप देंगे)',
    openingPaymentAdvance: 'भुगतान (एडवांस)',
    errSelectSupplier: 'कृपया सप्लायर चुनें।',
    savePurchase: 'खरीद सेव करें',
    savePayment: 'भुगतान सेव करें',
    youPaid: 'आपने चुकाए',
    youGave: 'आपने दिए',
    youGot: 'आपको मिले',
    paymentMadeToSupplier: 'सप्लायर को भुगतान किया',
    creditGiven: 'उधार दिया',
    paymentReceived: 'भुगतान प्राप्त हुआ',
    errDeleteParty: 'पार्टी हटाई नहीं जा सकी।',
    errDeleteTx: 'लेन-देन हटाया नहीं जा सका।',

    supplierLedgerSub: 'सप्लायर भुगतान खाता',
    customerLedgerSub: 'ग्राहक उधार खाता',
    partyType: 'पार्टी का प्रकार',
    partyName: 'पार्टी का नाम',
    customerNamePlaceholder: 'जैसे रमेश किराना स्टोर',
    supplierNamePlaceholder: 'जैसे प्रिया होलसेल सप्लायर्स',
    openingPaidAmountOptional: 'शुरुआती भुगतान राशि (वैकल्पिक)',
    openingBalanceOptional: 'शुरुआती बैलेंस (वैकल्पिक)',
    openingBalanceDirection: 'शुरुआती बैलेंस की दिशा',
    youWillGetGave: 'ग्राहक से लेने हैं (आपको मिलेंगे)',
    youWillGiveGot: 'ग्राहक को देने हैं (आप देंगे)',
    paymentMethod: 'भुगतान का तरीका',
    openingDate: 'शुरुआती तारीख',
    saveParty: 'पार्टी सेव करें',
    errPartyNameRequired: 'पार्टी का नाम आवश्यक है।',
    errOpeningAmountPositive: 'शुरुआती राशि मान्य धनात्मक संख्या होनी चाहिए।',
    errUnableSaveParty: 'पार्टी सेव नहीं हो सकी।',

    editCashbookEntry: 'कैशबुक एंट्री बदलें',
    editLedgerEntry: '{name} एंट्री बदलें',
    cashInEntry: 'कैश इन एंट्री',
    cashOutEntry: 'कैश आउट एंट्री',
    payParty: '{name} को भुगतान करें',
    youGaveTo: '{name} को आपने दिए',
    youGotFrom: '{name} से आपको मिले',
    dailyCashRegister: 'दैनिक नकद रजिस्टर',
    supplierPaymentSub: 'सप्लायर भुगतान (आपने चुकाए)',
    customerLedgerEntrySub: 'ग्राहक खाता एंट्री',
    cashInPlus: 'नकद आया (+)',
    cashOutMinus: 'नकद गया (-)',
    hintSupplierPay: 'इस सप्लायर को किया गया भुगतान दर्ज किया जा रहा है।',
    hintCustomerGave: 'ग्राहक को उधार दिया -> "आपको मिलेंगे" बढ़ेगा।',
    hintCustomerGot: 'ग्राहक से भुगतान मिला -> "आपको मिलेंगे" घटेगा।',
    amountLabel: 'राशि',
    entryDate: 'एंट्री की तारीख',
    detailsNoteOptional: 'विवरण / नोट (वैकल्पिक)',
    supplierNotePlaceholder: 'जैसे माल का बिल, इनवॉइस #12',
    customerNotePlaceholder: 'जैसे बिल #104, राशन, एडवांस',
    saveChanges: 'बदलाव सेव करें',
    saveEntry: 'एंट्री सेव करें',
    errAmountGreaterZero: 'कृपया 0 से बड़ी राशि दर्ज करें।',
    errUnableSaveEntry: 'एंट्री सेव नहीं हो सकी।',

    sitesTitle: 'साइट्स',
    sitesHeaderSub: '{count} साइट्स • कुल {total}',
    sitesDropdownLabel: 'साइट्स',
    selectCustomerLabel: 'ग्राहक चुनें',
    dateLabel: 'तारीख',
    amountAndBillLabel: 'राशि और बिल अटैचमेंट',
    noteOptionalLabel: 'नोट (वैकल्पिक)',
    siteNotePlaceholder: 'जैसे सीमेंट बोरी, रेत, मजदूरी...',
    attachBill: 'बिल जोड़ें',
    billAdded: 'बिल जुड़ा हुआ है',
    siteBillsHeader: '{name} बिल ({count})',
    allSiteBillsHeader: 'सभी साइट बिल ({count})',
    manageSiteDetails: 'साइट विवरण देखें →',
    noBillsAddedYet: 'अभी कोई बिल नहीं जुड़ा है',
    noBillsAddedSub:
      'ऊपर साइट और ग्राहक चुनें, तारीख, राशि, नोट और बिल जोड़ें फिर सेव दबाएं।',
    viewBillPrefix: 'बिल देखें: {name}',
    attachmentFallback: 'फ़ाइल',
    deleteSiteBillTitle: 'साइट बिल हटाएं',
    removeSiteBillMsg: 'क्या यह साइट बिल एंट्री हटाना चाहते हैं?',
    siteBillSaved: 'साइट बिल सेव हो गया।',
    siteBillUpdated: 'साइट बिल अपडेट हो गया।',
    errSelectSite: 'कृपया एक साइट चुनें या जोड़ने के लिए + दबाएं।',
    errSelectCustomer: 'कृपया एक ग्राहक चुनें।',
    errSelectCustomerOrSupplier: 'कृपया एक ग्राहक या सप्लायर चुनें।',
    errAmountOrBill: 'कृपया 0 से अधिक राशि दर्ज करें या बिल जोड़ें।',
    errOpenBillFile: 'संलग्न बिल फ़ाइल नहीं खुल सकी।',
    errDeleteSiteEntry: 'साइट एंट्री हटाई नहीं जा सकी।',
    errUnableSaveSiteEntry: 'साइट एंट्री सेव नहीं हो सकी।',
    tapPlusAddFirstSite: 'अपनी पहली साइट जोड़ने के लिए + दबाएं',
    selectSearchSite: 'साइट चुनें और खोजें...',
    selectSiteModalTitle: 'साइट चुनें',
    searchSitePlaceholder: 'साइट का नाम या स्थान खोजें...',
    noSitesYet: 'अभी कोई साइट नहीं जोड़ी गई है।',
    noMatchingSite: 'कोई मेल खाती साइट नहीं मिली।',
    addNewSite: 'नई साइट जोड़ें',
    selectSearchCustomer: 'ग्राहक चुनें और खोजें...',
    selectCustomerModalTitle: 'ग्राहक चुनें',
    searchCustomerModalPlaceholder: 'नाम या फोन से ग्राहक खोजें...',
    noCustomersYet: 'अभी कोई ग्राहक नहीं जोड़ा गया है।',
    noMatchingCustomer: 'कोई मेल खाता ग्राहक नहीं मिला।',
    addNewCustomer: 'नया ग्राहक जोड़ें',
    updateSiteDetails: 'साइट विवरण अपडेट करें',
    addNewBuilderSite: 'नई बिल्डर साइट जोड़ें',
    nameOfSite: 'साइट का नाम',
    nameOfSitePlaceholder: 'जैसे ग्रीन वैली विला, प्लॉट 14',
    locationOptional: 'स्थान / पता (वैकल्पिक)',
    locationPlaceholder: 'जैसे सेक्टर 12, मेन रोड',
    saveSite: 'साइट सेव करें',
    errNameOfSiteRequired: 'साइट का नाम आवश्यक है।',
    errUnableSaveSite: 'साइट सेव नहीं हो सकी।',
    siteDetails: 'साइट विवरण',
    loadingSite: 'साइट लोड हो रही है...',
    siteNotFound: 'साइट नहीं मिली।',
    builderSiteFallback: 'बिल्डर साइट',
    totalSiteAmount: 'कुल साइट राशि',
    siteNetBalance: 'साइट नेट बैलेंस',
    billSingular: 'बिल',
    billPlural: 'बिल',
    noBillsRecordedYet: 'अभी कोई बिल दर्ज नहीं है',
    noBillsRecordedSub:
      'इस साइट के खर्च और बिल जोड़ने के लिए नीचे राशि और बिल जोड़ें दबाएं।',
    addAmountAndBill: 'राशि और बिल जोड़ें',
    editSiteBill: 'साइट बिल बदलें',
    addSiteBill: 'साइट बिल जोड़ें',
    billDate: 'बिल की तारीख',
    siteModalNotePlaceholder: 'जैसे रेत 2 ट्रैक्टर, मजदूरी भुगतान',
    deleteSiteTitle: 'साइट हटाएं',
    deleteSiteMsg: 'क्या {name} और इसके सभी बिल हटाना चाहते हैं?',
    errDeleteSite: 'साइट हटाई नहीं जा सकी।',

    reportsAndSummary: 'रिपोर्ट्स और सारांश',
    reportsHeaderSub: '{count} ग्राहक और सप्लायर एंट्री • ऑफ़लाइन',
    customerReceivable: 'ग्राहकों से लेना है',
    totalPayable: 'कुल देना है',
    exportShareReport: 'बिज़नेस रिपोर्ट एक्सपोर्ट और शेयर करें',
    exportShareReportSub:
      'WhatsApp या PDF के लिए आज, साप्ताहिक, मासिक या वार्षिक चुनें',
    pdfReport: 'PDF रिपोर्ट',
    styledStatement: 'फ़ॉर्मेटेड स्टेटमेंट',
    csvExcel: 'CSV / Excel',
    shareableSheet: 'शेयर करने योग्य शीट',
    creating: 'बन रहा है...',
    viewSuppliers: 'सप्लायर देखें',
    builderSitesTotal: 'बिल्डर साइट्स कुल ({count} {unit})',
    siteSingular: 'साइट',
    sitePlural: 'साइट्स',
    viewSites: 'साइट्स देखें',
    pendingCollections: 'बाकी वसूली ({count})',
    pendingPayments: 'बाकी भुगतान ({count})',
    allBalancesSettled: 'सभी ग्राहकों का हिसाब पूरा हो चुका है।',
    allPaymentsSettled: 'सभी बकाया भुगतान हिसाब पूरे हो चुके हैं।',
    recentEntries: 'हाल की ग्राहक और सप्लायर एंट्री',
    noTransactionsRecordedYet: 'अभी तक कोई लेन-देन दर्ज नहीं है।',
    paidPrefix: 'चुकाए ',
    gavePrefix: 'दिए ',
    gotPrefix: 'मिले ',
    customerOrSupplierFallback: 'ग्राहक / सप्लायर',
    exportPdfModalTitle: 'PDF रिपोर्ट एक्सपोर्ट करें',
    exportCsvModalTitle: 'CSV / Excel रिपोर्ट एक्सपोर्ट करें',
    selectTimeRangeSub: 'फ़ाइल बनाने और शेयर करने के लिए समय चुनें',
    periodToday: 'आज',
    periodWeekly: 'साप्ताहिक',
    periodMonthly: 'मासिक',
    periodYearly: 'वार्षिक',
    periodTodayDesc: 'आज के लेन-देन',
    periodWeeklyDesc: 'पिछले 7 दिनों की रिपोर्ट',
    periodMonthlyDesc: 'मौजूदा महीने की रिपोर्ट',
    periodYearlyDesc: 'मौजूदा साल की रिपोर्ट',
    reportReadyMsg: '{period} {format} तैयार है ({filename})।',
    errExportReport: '{format} रिपोर्ट एक्सपोर्ट नहीं हो सकी।',

    cashbookMonthChart: 'कैशबुक महीनेवार चार्ट',
    partiesMonthChart: 'पार्टी महीनेवार चार्ट',
    breakdownSelectedMonth: 'चुने हुए महीने का विवरण',
    shareTotalActivityMonth: 'महीने के अनुसार कुल गतिविधि का हिस्सा',
    tapMonthBarInspect: 'देखने के लिए महीने के बार पर टैप करें',
    pieChart: 'पाई चार्ट',
    barChart: 'बार चार्ट',
    noMonthlyEntriesYet:
      'अभी कोई मासिक एंट्री नहीं है। चार्ट देखने के लिए लेन-देन दर्ज करें।',
    selectedMonth: 'चुना हुआ महीना',
    allMonths: 'सभी महीने',
    allMetrics: 'सभी आंकड़े',
    cashInLabel: 'नकद आया',
    cashOutLabel: 'नकद गया',
    receivedLabel: 'प्राप्त',
    paidLabel: 'भुगतान',
    creditGivenLabel: 'उधार दिया',
    creditShortLabel: 'उधार',
    summarySuffix: '{month} सारांश',
    netLabel: 'शुद्ध',
    mostActiveParties: 'सबसे सक्रिय पार्टियां',
    mostActivePartiesSub: 'जिनके साथ आप सबसे अधिक लेन-देन करते हैं',
    byEntries: 'एंट्री से',
    byAmount: 'राशि से',
    noFrequentPartiesYet:
      'सबसे सक्रिय ग्राहक और सप्लायर देखने के लिए लेन-देन दर्ज करें।',
    totalEntriesCenter: 'कुल एंट्री',
    totalVolumeCenter: 'कुल राशि',
    cashbookPaymentMethods: 'कैशबुक भुगतान के तरीके',
    partiesPaymentMethods: 'पार्टी भुगतान के तरीके',
    totalPrefix: 'कुल: {amount}',

    profileAndSettings: 'प्रोफ़ाइल और सेटिंग्स',
    profileHeaderSub: 'ऑफ़लाइन SQLite स्टोरेज • डेटा प्रबंधन',
    myBusinessFallback: 'मेरा बिज़नेस',
    ownerPrefix: 'मालिक: {name}',
    userFallback: 'यूज़र',
    ownerNameLabel: 'मालिक का नाम',
    businessNameLabel: 'बिज़नेस का नाम',
    enterOwnerNamePlaceholder: 'मालिक का नाम दर्ज करें',
    enterBusinessNamePlaceholder: 'बिज़नेस का नाम दर्ज करें',
    saveBusinessProfile: 'बिज़नेस प्रोफ़ाइल सेव करें',
    errOwnerAndBusinessRequired: 'मालिक और बिज़नेस का नाम आवश्यक है।',
    profileSavedOffline: 'बिज़नेस प्रोफ़ाइल ऑफ़लाइन सेव हो गई।',
    errFailedUpdateProfile: 'प्रोफ़ाइल अपडेट नहीं हो सकी।',
    zipBackupReady: 'पूर्ण ZIP बैकअप तैयार है ({filename})।',
    errFailedCreateBackup: 'ZIP बैकअप नहीं बन सका।',
    customersStat: 'ग्राहक',
    suppliersStat: 'सप्लायर',
    sitesStat: 'साइट्स',
    dataManagement: 'डेटा प्रबंधन',
    dataManagementSub:
      'ऑफ़लाइन SQLite एक्सपोर्ट, WhatsApp CSV शेयरिंग और पूर्ण ZIP बैकअप',
    exportReportsTitle: 'रिपोर्ट्स एक्सपोर्ट करें',
    exportReportsHint:
      'ग्राहक, सप्लायर और लेन-देन की CSV WhatsApp पर शेयर करें',
    exportCompleteBackupTitle: 'पूर्ण बैकअप एक्सपोर्ट करें',
    creatingZipBackup: 'ZIP बैकअप बन रहा है...',
    exportCompleteBackupHint:
      'पूरा अकाउंट ZIP सेव या शेयर करें (बिना पासवर्ड)',
    importCsvTitle: 'CSV इम्पोर्ट करें',
    importCsvHint: 'Downloads या WhatsApp से CSV जांचकर जोड़ें',
    restoreBackupTitle: 'बैकअप रिस्टोर करें',
    restoreBackupHint: 'इस अकाउंट में ZIP बैकअप सुरक्षित रूप से रिस्टोर करें',
    tryDemoAccount: 'डेमो अकाउंट आज़माएं (3+ महीने का डेटा)',
    signingInDemo: 'डेमो अकाउंट लोड हो रहा है...',
    loadSampleDataTitle: 'सैंपल डमी डेटा लोड करें',
    loadingSampleData: 'सैंपल डेटा लोड हो रहा है...',
    loadSampleDataHint: 'ग्राहक, सप्लायर, साइट्स और 3+ महीने की एंट्री जोड़ें',
    loadSampleDataConfirmTitle: '3+ महीने का डमी डेटा लोड करें',
    loadSampleDataConfirmMsg:
      'क्या इस अकाउंट में 8 ग्राहक, 6 सप्लायर, 6 साइट्स, प्रोडक्ट्स और 3+ महीने के लेन-देन (21+ दिन/माह) जोड़ने हैं?',
    loadSampleDataAction: 'डेटा लोड करें',
    sampleDataLoadedMsg:
      '{customers} ग्राहक, {suppliers} सप्लायर, {sites} साइट्स और {transactions} लेन-देन ({months} महीने) लोड हुए।',
    errFailedLoadSampleData: 'सैंपल डमी डेटा लोड नहीं हो सका।',
    businessTools: 'बिज़नेस टूल्स',
    viewBusinessReports: 'बिज़नेस रिपोर्ट्स देखें',
    addCustomerSupplier: 'ग्राहक / सप्लायर जोड़ें',
    addBuilderSite: 'बिल्डर साइट जोड़ें',
    logout: 'लॉगआउट',

    exportReportsSubtitle: 'WhatsApp, Gmail द्वारा असली CSV या PDF शेयर करें',
    shareDataCsvFiles: 'डेटा CSV फ़ाइलें शेयर करें',
    csvOptCustomersTitle: 'ग्राहक और सप्लायर CSV',
    csvOptCustomersSub: 'नाम, फोन, प्रकार और बैलेंस एक्सपोर्ट करें',
    csvOptTransactionsTitle: 'लेन-देन CSV',
    csvOptTransactionsSub: 'सभी उधार/भुगतान एंट्री और तरीके एक्सपोर्ट करें',
    csvOptCompleteTitle: 'पूर्ण अकाउंट डेटा CSV',
    csvOptCompleteSub: 'सारांश, ग्राहक, सप्लायर और लेन-देन एक्सपोर्ट करें',
    recordsCount: '{count} रिकॉर्ड',
    totalRecordsCount: 'कुल {count} रिकॉर्ड',
    viewAll: 'सभी देखें',
    showingFirstOf: '{total} में से पहले {shown}',
    searchRecordsPlaceholder: 'नाम, तारीख, साइट या नोट से खोजें...',
    shareCsvBtn: 'CSV शेयर करें',
    periodBusinessReport: 'अवधि बिज़नेस रिपोर्ट (PDF / CSV)',
    generating: 'बन रहा है...',
    exportPdfBtn: 'PDF एक्सपोर्ट',
    exportCsvBtn: 'CSV एक्सपोर्ट',
    sharedDownloadedMsg: '{filename} शेयर / डाउनलोड हो गया',
    errExportFailed: 'एक्सपोर्ट विफल रहा।',
    errReportExportFailed: 'रिपोर्ट एक्सपोर्ट विफल रहा।',

    importCsvSubtitle: 'Downloads या WhatsApp से CSV जांचें और ट्रांसफ़र करें',
    csvTypeStep: '1. CSV प्रकार',
    typeAutoDetect: 'ऑटो डिटेक्ट',
    typeCustomers: 'ग्राहक',
    typeTransactions: 'लेन-देन',
    typePayments: 'भुगतान',
    typeProducts: 'प्रोडक्ट्स',
    typeSites: 'साइट्स',
    typeSiteEntries: 'साइट बिल',
    readingFile: 'फ़ाइल पढ़ी जा रही है...',
    selectedChooseAnother: 'चयनित: {name} (दूसरी चुनें)',
    selectCsvFileStep: '2. CSV फ़ाइल चुनें',
    csvImportSummary: 'CSV इम्पोर्ट सारांश',
    successfullyImported: 'सफलतापूर्वक इम्पोर्ट: {count}',
    linkedPartiesCreated: 'जुड़ी पार्टियां बनीं: {count}',
    skippedDuplicates: 'छोड़े गए (डुप्लिकेट): {count}',
    failedValidationErrors: 'विफल (त्रुटियां): {count}',
    previewTitle: 'प्रीव्यू ({type})',
    totalRowsLbl: 'कुल पंक्तियां',
    readyLbl: 'तैयार',
    duplicatesLbl: 'डुप्लिकेट',
    errorsLbl: 'त्रुटियां',
    autoCreatePartiesNote:
      'लेन-देन के संबंध बनाए रखने के लिए {count} लापता ग्राहक/सप्लायर अपने आप बन जाएंगे।',
    sampleRecordsTitle: 'इम्पोर्ट होने वाले नमूना रिकॉर्ड:',
    validationErrorsTitle: 'सत्यापन त्रुटियां (पहले {count}):',
    rowPrefix: 'पंक्ति {num}: {msg}',
    importValidRecordsBtn: '{count} मान्य रिकॉर्ड इम्पोर्ट करें',
    nothingNewToImport: 'इम्पोर्ट करने के लिए कुछ नया नहीं',
    errUnsupportedCsvFile: 'असमर्थित फ़ाइल "{name}"। कृपया .csv फ़ाइल चुनें।',
    errCouldNotReadCsv: 'चयनित CSV फ़ाइल पढ़ी नहीं जा सकी।',
    errValidateCsvType: 'इस प्रकार के साथ CSV सत्यापित नहीं हो सका।',
    errImportRolledBack: 'इम्पोर्ट विफल रहा और बदलाव वापस ले लिए गए।',

    backupRestoreTitle: 'बैकअप और रिस्टोर',
    backupRestoreSubtitle: 'CSVs और मेनिफ़ेस्ट के साथ ZIP फ़ाइल (बिना पासवर्ड)',
    exportCompleteBackupCardTitle: 'पूर्ण अकाउंट बैकअप एक्सपोर्ट करें',
    exportCompleteBackupCardSub:
      '{parties} ग्राहकों-सप्लायरों, {sites} साइट्स, {transactions} लेन-देन और {siteEntries} साइट बिल को एक ZIP फ़ाइल में पैक करता है।',
    processing: 'प्रोसेस हो रहा है...',
    exportCompleteBackupZipBtn: 'पूर्ण बैकअप एक्सपोर्ट (.zip)',
    restoreBackupFromZipTitle: 'ZIP से बैकअप रिस्टोर करें',
    restoreBackupFromZipSub:
      'Downloads या WhatsApp से MyKhata ZIP बैकअप चुनें। SQLite में सुरक्षित रूप से रिस्टोर होगा।',
    selectedPickAnother: 'चयनित: {name} (दूसरी चुनें)',
    selectBackupZipBtn: 'बैकअप ZIP फ़ाइल चुनें',
    restoreSummaryTitle: 'रिस्टोर सारांश',
    customersSuppliersImported: 'ग्राहक/सप्लायर इम्पोर्ट: {count}',
    sitesImported: 'साइट्स इम्पोर्ट: {count}',
    transactionsImported: 'लेन-देन इम्पोर्ट: {count}',
    siteBillsImported: 'साइट बिल इम्पोर्ट: {count}',
    paymentsImported: 'भुगतान इम्पोर्ट: {count}',
    productsImported: 'प्रोडक्ट्स इम्पोर्ट: {count}',
    duplicatesSkipped: 'डुप्लिकेट छोड़े गए: {count}',
    validatedBackupPreview: 'सत्यापित बैकअप प्रीव्यू',
    sourceBusinessLabel: 'मूल बिज़नेस: {business} ({owner})',
    exportedLabel: 'एक्सपोर्ट तारीख: {date}',
    siteBillsLbl: 'साइट बिल',
    attachmentsIncluded: 'शामिल बिल अटैचमेंट: {count}',
    paymentsLbl: 'भुगतान',
    productsLbl: 'प्रोडक्ट्स',
    duplicatesErrorsLine: 'छोड़ने वाले डुप्लिकेट: {dups} • त्रुटियां: {errs}',
    restoreRecordsBtn: '{count} रिकॉर्ड रिस्टोर करें',
    allBackupRecordsExist: 'सभी बैकअप रिकॉर्ड पहले से मौजूद हैं',
    zipCreatedReadyMsg:
      'ZIP बैकअप तैयार है ({filename})। पासवर्ड सुरक्षित रूप से हटा दिए गए हैं।',
    errBackupExportFailed: 'बैकअप एक्सपोर्ट विफल रहा।',
    errInvalidBackupZip: 'अमान्य या खराब बैकअप ZIP।',
    backupRestoredMsg: 'बैकअप SQLite में सुरक्षित रूप से रिस्टोर हो गया।',
    errRestoreRolledBack: 'रिस्टोर विफल रहा और वापस ले लिया गया।',

    productsCatalogTitle: 'प्रोडक्ट्स सूची',
    productsInSqlite: 'SQLite में {count} आइटम',
    skuPrefix: 'SKU: {sku} • ',
    stockPrefix: 'स्टॉक: {stock} {unit}',
    noProductsYet: 'अभी कोई प्रोडक्ट नहीं है',
    noProductsSub:
      'ऑफ़लाइन प्रोडक्ट्स सेव करने के लिए ऊपर जोड़ें पर टैप करें।',
    editProduct: 'प्रोडक्ट बदलें',
    addProduct: 'प्रोडक्ट जोड़ें',
    productNameLabel: 'प्रोडक्ट का नाम',
    productNamePlaceholder: 'जैसे बासमती चावल 5kg',
    skuCodeLabel: 'SKU / कोड (वैकल्पिक)',
    skuCodePlaceholder: 'जैसे RICE-05',
    priceLabel: 'कीमत',
    stockLabel: 'स्टॉक',
    unitLabel: 'इकाई',
    unitPlaceholder: 'पीस / किग्रा / बॉक्स',
    deleteProductTitle: 'प्रोडक्ट हटाएं',
    removeProductMsg: 'क्या "{name}" को हटाना चाहते हैं?',
    errProductNameRequired: 'प्रोडक्ट का नाम आवश्यक है।',
    errPriceMin: 'कीमत 0 या अधिक होनी चाहिए।',
    errStockMin: 'स्टॉक 0 या अधिक होना चाहिए।',
    errUnableSaveProduct: 'प्रोडक्ट सेव नहीं हो सका।',

    weekdaysShort: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    monthsFull: [
      'जनवरी',
      'फ़रवरी',
      'मार्च',
      'अप्रैल',
      'मई',
      'जून',
      'जुलाई',
      'अगस्त',
      'सितंबर',
      'अक्टूबर',
      'नवंबर',
      'दिसंबर',
    ],
  },
};

export type TranslationKey = keyof TranslationDictionary;

export function translate(
  language: AppLanguage,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[language] ?? TRANSLATIONS.en;
  const raw = dict[key];
  if (typeof raw !== 'string') {
    return String(TRANSLATIONS.en[key]);
  }
  if (!params) {
    return raw;
  }
  return raw.replace(/\{(\w+)\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}
