// Static content shown in the Figma designs that has no backend yet.

export const GIFT_CARDS = [
  { id: 'drink10', title: '10% OFF on your next drink', body: 'Show this card at your next hangout to get 10% off your drink.' },
  { id: 'meal20', title: '20% OFF on your next meal', body: 'Show this card at your next hangout to get 20% off your meal.' },
  { id: 'matcha', title: 'Free matcha drink on your next order', body: 'Show this card at your next hangout to get a free matcha drink.' },
];

export const NEIGHBOURHOODS = ['GS Road', 'Uzan Bazar', 'Ganeshguri', 'Beltola', 'Hatigaon'];

export const ACTIVITY_SUGGESTIONS = ['salsa dancing', 'going to bars', 'rock climbing', 'songwriting', 'exploring new restaurants', 'board games', 'trekking'];

export const HELP_TOPICS = [
  ['Profile', 'Update email, password, and profile settings'],
  ['Events & reminders', 'Manage RSVPs, reminders, and event details'],
  ['Safety & reporting', 'Report concerns, block users, or review community rules'],
];

export const SUPPORT_EMAIL = 'support@6flames.app';

export const LEGAL = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 7, 2026',
    sections: [
      ['1. Scope', 'This Privacy Policy explains how 6Flames collects, uses, and shares personal information when you use our app, attend events, or interact with our services.'],
      ['2. Information Collected', 'We collect information you provide directly, such as account and profile details. If you choose to verify your identity, we receive details from your ID for that check only (see "Identity Verification" below). Additionally, we collect event activity, contacts or connections, location when permitted, device and usage data, communications, and payment transaction metadata.'],
      ['Identity Verification', 'Why we verify: so the people you meet at a table are who they say they are, and are 18 or older. Verification is optional and you can use Aadhaar, a PAN card or a driving licence. With your explicit consent, DigiLocker (the Government of India’s document service) shares the document you choose with our verification partner, Cashfree Payments, who passes us your name, date of birth and ID number. We use them once, to check that they match your profile, that you are 18 or older, and that the ID is not already used on another account. We then keep only: that you are verified, the method, the date, our partner’s reference number, the last 4 characters of your ID number, and a one-way coded value of the ID that lets us spot it being reused. We never store your full Aadhaar number, your photo, the document or its XML file. Other members only see a Verified badge. We process this data under India’s Digital Personal Data Protection Act, 2023. You can withdraw consent at any time by deleting your account in Settings, which deletes your verification record.'],
      ['3. Use of Information', 'We use this information to provide and improve our services, verify your identity, facilitate payments, personalize your experience, and communicate with you about events and updates.'],
      ['4. Legal Bases & Consent', 'Where required, we rely on your consent, our contract with you, and our legitimate interests to process your information. You can withdraw consent at any time in Settings.'],
      ['5. Sharing', 'We never sell your data. We share it only with service providers who help us run 6Flames (such as payment and verification partners) and when required by law.'],
      ['6. Your Choices', 'You can update your profile, manage notifications, and delete your account at any time from Settings.'],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    sections: [
      ['1. Acceptance of Terms', 'By accessing or using 6Flames, you agree to these Terms and Conditions. If you do not agree, please do not use our service. These terms apply to all users, including guests, hosts, and organizers.'],
      ['2. Eligibility and Age Requirements', 'You must be at least 18 years old to use 6Flames. By creating an account, you represent that you meet this age requirement and have the legal capacity to enter into these Terms.'],
      ['3. Account Registration and Security', 'You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account. We are not liable for any losses caused by unauthorized access.'],
      ['4. Identity Verification', 'We may require identity verification to ensure safety and compliance. You agree to provide accurate information and comply with any verification processes we implement.'],
      ['5. Acceptable Conduct and Community Standards', 'You must use 6Flames in a lawful and respectful manner. Harassment, discrimination, or any form of hate speech is strictly prohibited. We reserve the right to remove any content that violates these standards.'],
      ['6. Reservations and Attendance', 'A reservation holds your seat at a table. Please arrive on time and let us know as early as possible if you cannot attend.'],
      ['7. Payments, Gift Cards, Discounts', 'Reservation fees are shown before you pay. Gift cards and discounts are applied automatically at checkout where eligible and have no cash value.'],
    ],
  },
  guidelines: {
    title: 'Community Guidelines',
    intro: ['Welcome to 6Flames', '6Flames is a community built on connection, creativity, and mutual respect. These guidelines help us keep the space safe, welcoming, and fun for everyone. We want you to feel at home here, but we also want to be clear about what we expect from each other.'],
    sections: [
      ['1. Purpose of the Community', '6Flames is a space for people to gather, share ideas, and build meaningful relationships. We are here to support each other, learn from each other, and have a good time.'],
      ['2. Respect & Inclusion', 'Treat others the way you want to be treated. Be kind, listen actively, and respect people’s differences. We celebrate diversity and expect everyone to feel included.'],
      ['3. Zero Tolerance Policy', 'We have zero tolerance for harassment, hate speech, threats, stalking, or discrimination of any kind. If you see it, report it immediately.'],
      ['4. Consent & Boundaries', 'Consent is mandatory. Respect people’s personal boundaries and physical space. If someone says no, stop immediately.'],
      ['5. Authenticity & Accuracy', 'Be yourself. Your profile should accurately represent who you are and what you’re looking for. Misrepresentation can lead to removal.'],
    ],
  },
  refund: {
    title: 'Refund & Cancellation',
    sections: [
      ['1. Cancelling a Reservation', 'You can cancel a reservation from the event page using Cancel Booking. Your seat is released to other members straight away.'],
      ['2. Refunds', 'Cancellations made more than 24 hours before the event are refunded to the original payment method within 5–7 business days. Later cancellations are not refundable.'],
      ['3. Event Changes', 'If 6Flames cancels or significantly changes an event, you will receive a full refund or the option to move to another table.'],
    ],
  },
};
