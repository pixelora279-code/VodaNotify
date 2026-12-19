# Android companion app — planned

No APK is included yet. The Android companion will require explicit user consent for any notification access and must collect only the minimum fields needed for the dashboard.

Before implementation:
- Confirm supported Android versions and device models.
- Review current Google Play policies for notification-listener and SMS permissions.
- Do not request wallet PINs, OTPs, passwords, or broad unrelated access.
- Do not treat parsed notifications as authoritative financial confirmation.
- Test locally with synthetic notification examples before connecting a real device.
