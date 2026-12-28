# Request for review of a Vivo App Store installation warning

Hello Vivo Support,

Please route this report to the V-Appstore installation security team. On a Vivo V2025 running Android 13, App Store 7.40.1.1 displays “Risk detected” for Rupee Raiser 3.6 (9), package com.rupeeraiser.web. The warning states that installation may compromise device, privacy and financial data. The details panel offers five categories without an identifiable rule or malware family.

We reproduced this by opening three local APKs with the Vivo APK handler. The debug build, signed personal release and signed public release produced identical wording. We stopped before installation. The public build has no SMS permissions or SMS receiver. It has optional notification access for local financial alert review, microphone support and native widgets.

Public APK SHA-256 is f469b2d1cb2091eb80b023274b5553569c78391bf027712dd7873e65203aef3a.

Release signing certificate SHA-256 is 5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74.

Could you confirm whether the warning comes from distribution-source policy, package or certificate reputation, permission classification or an identified security finding? Please provide the rule or detection identifier, remediation guidance and secure submission process for developer review.

Thank you.
