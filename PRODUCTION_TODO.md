# Production Readiness Checklist

**Current Score: 35/100** - Significant work needed before App Store/Play Store launch

---

## Critical Blockers (Must Fix Before Submission)

### 1. iOS Privacy Manifest (REQUIRED - Apple will reject without this)
- [ ] Create `ios/PrivacyInfo.xcprivacy` file
- [ ] Declare UserDefaults API usage (via AsyncStorage)
- [ ] Declare any file system access
- [ ] Declare data collection practices (none for this app)

### 2. Privacy Policy
- [ ] Create privacy policy document
- [ ] Host at public URL
- [ ] Add URL to `app.json` under `expo.ios.privacyPolicyUrl`
- [ ] Document: local-only storage, no data collection, no tracking
- [ ] Document notification permission usage

### 3. EAS Build Setup
- [ ] Create `eas.json` configuration file
- [ ] Configure development, preview, and production profiles
- [ ] Set up iOS provisioning profiles
- [ ] Set up Android keystore
- [ ] Test build pipeline for both platforms

---

## Week 1: Compliance & Configuration

### App Configuration
- [ ] Add privacy manifest for iOS 17+
- [ ] Create `eas.json` for automated builds
- [ ] Add environment configuration (dev/staging/prod)
- [ ] Set up versioning strategy (semantic versioning)
- [ ] Create staging bundle identifier variants

### Code Quality
- [ ] Remove or replace 19 `console.log/error` statements:
  - `src/services/storage.ts` (10 occurrences)
  - `src/services/notifications.ts` (6 occurrences)
  - `src/hooks/useTrips.ts` (1 occurrence)
  - `src/context/ThemeContext.tsx` (2 occurrences)
- [ ] Create logger utility with environment-aware output
- [ ] Add error boundary component at root layout
- [ ] Handle DST transitions in date calculations

### Android Security
- [ ] Add `android.usesCleartextTraffic: false` to app.json
- [ ] Configure `android.allowBackup: false` or add backup rules
- [ ] Add ProGuard/R8 configuration for release builds

---

## Week 2: Critical Fixes

### Data & Storage
- [ ] Add storage schema versioning
- [ ] Implement data migration system for schema changes
- [ ] Add runtime validation (Zod or TypeBox)
- [ ] Implement backup/restore functionality
- [ ] Add data export feature (JSON)
- [ ] Add double-confirmation for destructive operations
- [ ] Monitor storage usage (AsyncStorage limits)
- [ ] Implement transactional saves (trip + schedule atomic)

### Input Validation
- [ ] Validate airport codes against known list
- [ ] Validate date/time inputs (no past dates for new trips)
- [ ] Add min/max limits for prep days and stay duration
- [ ] Sanitize all user inputs
- [ ] Handle same departure/arrival airport edge case

### Notifications
- [ ] Save and cache permission status
- [ ] Show user-facing errors when scheduling fails
- [ ] Add test notification feature
- [ ] Show warning if notifications disabled
- [ ] Implement notification retry logic
- [ ] Batch schedule notifications (max 100 at a time)
- [ ] Add fallback in-app reminder system

### Error Handling
- [ ] Add error boundary component
- [ ] Create error UI components with retry actions
- [ ] Handle offline state explicitly
- [ ] Show network error recovery UI
- [ ] Handle corrupted data gracefully

---

## Week 3: Quality & Testing

### Testing Infrastructure
- [ ] Set up Jest for unit testing
- [ ] Set up React Native Testing Library
- [ ] Set up Detox or Appium for E2E testing
- [ ] Configure CI/CD with test gates

### Critical Test Coverage
- [ ] `jetLagAlgorithm.ts` - 100% coverage
  - [ ] Eastward travel calculations
  - [ ] Westward travel calculations
  - [ ] Multi-leg trips
  - [ ] Edge cases (same-day flights, DST, etc.)
- [ ] Storage CRUD operations
- [ ] Trip creation and validation
- [ ] Date/time calculations
- [ ] Notification scheduling

### Accessibility
- [ ] Add `testID` props on all interactive elements
- [ ] Add `accessibilityLabel` on buttons/inputs
- [ ] Add `accessibilityHint` where needed
- [ ] Add screen reader support text
- [ ] Replace emoji-only identifiers with text alternatives
- [ ] Verify dark mode contrast ratios
- [ ] Support system text size preferences
- [ ] Add keyboard navigation support

### UI/UX Improvements
- [ ] Add skeleton loaders during data loading
- [ ] Add loading state to Settings screen
- [ ] Add loading indicator for schedule generation
- [ ] Add error state display in schedule view
- [ ] Handle airport picker search failures
- [ ] Virtualize schedule days list (for large schedules)
- [ ] Debounce airport search input

### Performance
- [ ] Profile with React DevTools
- [ ] Add `useMemo` for trip summaries
- [ ] Use `React.memo` for list items
- [ ] Implement virtual scrolling for schedules
- [ ] Cache generated schedules with TTL
- [ ] Fix minute-tick re-render issue in useSchedule

---

## Week 4: Polish & Submission

### App Store Metadata (iOS)
- [ ] App name and subtitle
- [ ] Description (up to 4000 characters)
- [ ] Keywords (100 character limit)
- [ ] Screenshots (minimum 5, for all device sizes)
- [ ] App preview video (optional but recommended)
- [ ] 1024x1024 app icon
- [ ] Category selection (Health & Fitness or Travel)
- [ ] Age rating questionnaire
- [ ] Support URL
- [ ] Marketing URL (optional)
- [ ] Copyright information

### Play Store Metadata (Android)
- [ ] App name (50 character limit)
- [ ] Short description (80 characters)
- [ ] Full description (4000 characters)
- [ ] Screenshots (minimum 2, up to 8)
- [ ] Feature graphic (1024x500)
- [ ] Promo graphic (optional)
- [ ] Category selection
- [ ] Content rating questionnaire
- [ ] Privacy policy URL
- [ ] Contact email
- [ ] Permissions justification

### Legal & Compliance
- [ ] Terms of Service document
- [ ] GDPR compliance statement (if targeting EU)
- [ ] Data deletion capability documentation
- [ ] Copyright/trademark declarations

### Monitoring & Analytics
- [ ] Set up crash reporting (Sentry/Bugsnag/Firebase Crashlytics)
- [ ] Set up analytics (optional, privacy-respecting)
- [ ] Configure error alerting

### Beta Testing
- [ ] Set up TestFlight for iOS
- [ ] Set up Google Play Beta track
- [ ] Recruit beta testers
- [ ] Create feedback collection mechanism
- [ ] Plan for at least 1 week of beta testing

### Final QA
- [ ] Test on physical iOS device (17+)
- [ ] Test on physical Android device (13+)
- [ ] Test all user flows end-to-end
- [ ] Test notification delivery
- [ ] Test background behavior
- [ ] Test battery impact
- [ ] Test with accessibility features enabled
- [ ] Test offline scenarios

---

## Future Enhancements (Post-Launch)

### Features
- [ ] iCloud sync for iOS
- [ ] Google Drive backup for Android
- [ ] Apple Watch companion app
- [ ] Siri Shortcuts integration
- [ ] Calendar integration
- [ ] HealthKit integration (sleep data)
- [ ] Widget support

### Platform Optimization
- [ ] iPad-optimized layout
- [ ] Tablet support for Android
- [ ] Web app (PWA)

### Localization
- [ ] Multi-language support
- [ ] RTL layout support
- [ ] Timezone name localization

---

## File Checklist

### Files to Create
- [ ] `eas.json` - EAS build configuration
- [ ] `ios/PrivacyInfo.xcprivacy` - iOS privacy manifest
- [ ] `src/components/ErrorBoundary.tsx` - Error boundary component
- [ ] `src/utils/logger.ts` - Logging utility
- [ ] `src/utils/validation.ts` - Input validation utilities
- [ ] `__tests__/` - Test directory structure
- [ ] `PRIVACY_POLICY.md` - Privacy policy document
- [ ] `TERMS_OF_SERVICE.md` - Terms of service (optional)

### Files to Modify
- [ ] `app.json` - Add privacy URLs, Android security config
- [ ] `app/_layout.tsx` - Wrap with ErrorBoundary
- [ ] `src/services/storage.ts` - Add validation, migrations
- [ ] `src/services/notifications.ts` - Add error handling, retry
- [ ] `src/hooks/useSchedule.ts` - Fix re-render issue
- [ ] All components - Add accessibility props

---

## Quick Reference: App Store Requirements

| Requirement | iOS | Android | Status |
|-------------|-----|---------|--------|
| Privacy Policy | Required | Required | Missing |
| Privacy Manifest | Required (iOS 17+) | N/A | Missing |
| App Icon | 1024x1024 | Adaptive | Exists |
| Screenshots | Min 5 | Min 2 | Missing |
| Description | Required | Required | Missing |
| Age Rating | Required | Required | Missing |
| Support Contact | Required | Required | Missing |
| Crash Reporting | Recommended | Recommended | Missing |

---

## Estimated Timeline

| Phase | Duration | Focus |
|-------|----------|-------|
| Week 1 | 5-7 days | Compliance & Configuration |
| Week 2 | 5-7 days | Critical Fixes |
| Week 3 | 5-7 days | Testing & Accessibility |
| Week 4 | 5-7 days | Polish & Submission |
| Beta | 7-14 days | User Testing |

**Total: 4-6 weeks to production-ready**

---

*Last updated: 2026-01-25*
