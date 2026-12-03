import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { H1, K, P } from '@/components/ui/Typography';

const TERMS = [
  {
    heading: 'Agreement',
    body: 'By using Say It Well you agree to these Terms of Service. If you do not agree, please do not use the app.',
  },
  {
    heading: 'Who we are',
    body: 'Say It Well is a practice tool that helps you prepare for conversations, interviews, and everyday situations. It is not a medical device, therapy service, or treatment for anxiety, depression, or any other condition.',
  },
  {
    heading: 'Eligibility',
    body: 'You should be at least 16 years old to use Say It Well. If you are under 18, ask a parent or guardian before using the app or sharing personal information.',
  },
  {
    heading: 'Your account',
    body: 'You are responsible for keeping your device and sign-in details secure. Do not share your account. You may delete your local data or reset the app at any time from Settings or Profile.',
  },
  {
    heading: 'Membership',
    body: 'Some features may require a paid membership. Pricing, billing, and renewals (when live) are handled through the App Store or Google Play. Manage or cancel subscriptions in your store account settings.',
  },
  {
    heading: 'Acceptable use',
    body: 'Use Say It Well for personal practice only. Do not misuse the app, attempt to disrupt services, or upload content that is unlawful, harmful, or infringes others’ rights. Crisis or emergency situations need professional help — use local emergency services, not this app.',
  },
  {
    heading: 'Feedback and scores',
    body: 'Practice tips, transcripts, and R.O.O.M. scores are guidance to help you improve. They are not professional advice and results may vary. You decide how to apply any suggestions.',
  },
  {
    heading: 'Intellectual property',
    body: 'The Say It Well name, design, prompts, and app content belong to us or our licensors. You may not copy, redistribute, or reverse-engineer the app except as allowed by law.',
  },
  {
    heading: 'Disclaimer',
    body: 'The app is provided “as is.” To the fullest extent permitted by law, we disclaim warranties of merchantability, fitness for a particular purpose, and non-infringement. We are not liable for indirect or consequential losses arising from your use of the app.',
  },
  {
    heading: 'Changes',
    body: 'We may update these terms from time to time. Continued use after changes means you accept the updated terms. The latest version will always be available in the app.',
  },
  {
    heading: 'Contact',
    body: 'Questions about these terms? Use Help & feedback in the app.',
  },
];

const PRIVACY = [
  {
    heading: 'Overview',
    body: 'This Privacy Policy explains what Say It Well collects, why we collect it, how long it is kept, and how you can control or delete it. We design the product so your practice stays private by default.',
  },
  {
    heading: 'What we collect',
    body: 'Depending on how you use the app, we may process: account details (name, sign-in method), practice goals and plan preferences, voice recordings you make, transcripts and feedback scores, reminder schedule, appearance and accessibility settings, and optional feedback you send us.',
  },
  {
    heading: 'How we use it',
    body: 'We use this information to run the app, show your progress, deliver practice feedback, schedule reminders you opt into, improve the product, and respond when you contact us. We do not sell your personal data.',
  },
  {
    heading: 'Where it is stored',
    body: 'When you are signed in, profile, goals, practice plan, takes, scores, reports, and settings sync to your Say It Well account (hosted on Supabase). A local cache on your device keeps the app usable offline. Speech transcription and membership billing may be processed by trusted providers under contracts that protect your information.',
  },
  {
    heading: 'Microphone and speech',
    body: 'The microphone is used only when you choose to record a practice take. Speech recognition (when available) may produce a live or post-recording transcript so you can review what you said. Audio may be uploaded to your private account storage so you can replay takes after reinstalling. You can practise with typed or sample input if you prefer not to record.',
  },
  {
    heading: 'Retention',
    body: 'You control how long recordings are kept via Auto-delete recordings in Settings (Keep, After 30 days, or After 90 days). That policy applies on-device and to synced account data. You can also delete all recordings or delete your account from Profile or Settings.',
  },
  {
    heading: 'Sharing',
    body: 'We do not share your recordings or transcripts with other users. We may share limited data with infrastructure or analytics partners only as needed to operate the app, or when required by law.',
  },
  {
    heading: 'Your rights',
    body: 'Depending on where you live, you may have rights to access, correct, export, or delete your personal data. Use in-app controls first; for further requests, contact us via Help & feedback.',
  },
  {
    heading: 'Children',
    body: 'Say It Well is intended for users aged 16 and over. We do not knowingly collect personal data from younger children.',
  },
  {
    heading: 'Changes',
    body: 'We may update this policy as the product evolves. Material changes will be reflected in this screen. Please review it periodically.',
  },
  {
    heading: 'Contact',
    body: 'Privacy questions? Reach us through Help & feedback in the app.',
  },
];

export default function DocScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const isPrivacy = slug === 'privacy';
  const title = isPrivacy ? 'Privacy policy' : 'Terms of service';
  const sections = isPrivacy ? PRIVACY : TERMS;

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.top}>
        <H1 style={{ flex: 1 }} size={28}>
          {title}
        </H1>
        <Button title="Close" variant="soft" onPress={() => router.back()} />
      </View>
      <P style={styles.updated}>Last updated: November 2026</P>
      <Card>
        {sections.map((section, i) => (
          <View
            key={section.heading}
            style={i > 0 ? styles.section : undefined}
          >
            <K style={styles.heading}>{section.heading}</K>
            <P style={styles.body}>{section.body}</P>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  updated: {
    opacity: 0.7,
    marginBottom: 2,
  },
  section: {
    marginTop: 16,
  },
  heading: {
    marginBottom: 6,
  },
  body: {
    lineHeight: 22,
  },
});
