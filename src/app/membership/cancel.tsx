import { Redirect } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

import { noteIncomingUrl } from '@/lib/deep-links';

WebBrowser.maybeCompleteAuthSession();

export default function MembershipCancelScreen() {
  useEffect(() => {
    try {
      WebBrowser.dismissAuthSession();
    } catch {
      // Browser may already be closed.
    }
    void Linking.getInitialURL().then((url) => {
      if (url) noteIncomingUrl(url);
    });
  }, []);

  return <Redirect href="/membership" />;
}
