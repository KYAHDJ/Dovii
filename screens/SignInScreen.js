// screens/SignInScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { auth } from "../firebase";
import { colors } from "../theme";

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen({ navigation }) {
  const [loading, setLoading] = useState(false);

  // YOUR CLIENT IDS (you gave these)
  const WEB_CLIENT_ID = "260512490077-qln1n0ke4klb3sn6rqeei8trna4g4v7r.apps.googleusercontent.com";
  const ANDROID_CLIENT_ID = "260512490077-380a378o4oa5jpookhui7cn52ql1n0fk.apps.googleusercontent.com";

  // Hardcode the exact Expo redirect URI for your account/slug:
  const REDIRECT_URI = "https://auth.expo.io/@aikodaihbi/dovii";

  // Create the request
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: WEB_CLIENT_ID,
    webClientId: WEB_CLIENT_ID,
    androidClientId: ANDROID_CLIENT_ID,
    redirectUri: REDIRECT_URI,
    scopes: ["profile", "email"]
  });

  useEffect(() => {
    async function handleResponse() {
      if (response?.type === "success") {
        setLoading(true);
        try {
          // expo-auth-session puts tokens in response.authentication
          const authObj = response.authentication || response.params || {};
          const idToken = authObj.idToken || authObj.id_token || null;
          const accessToken = authObj.accessToken || authObj.access_token || null;

          if (!idToken && !accessToken) {
            throw new Error("No token returned by Google.");
          }

          // Create credential for Firebase
          const credential = GoogleAuthProvider.credential(idToken, accessToken);
          const userCred = await signInWithCredential(auth, credential);

          // Save user locally
          const user = userCred.user;
          const local = {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL
          };
          await AsyncStorage.setItem("@user", JSON.stringify(local));

          // navigate to Home (App.js listens to auth state too)
          navigation.replace("Home");
        } catch (err) {
          console.error("Firebase sign-in error:", err);
          Alert.alert("Sign-in failed", err.message || "Unknown error");
        } finally {
          setLoading(false);
        }
      } else if (response?.type === "error") {
        console.error("Google auth error:", response);
        Alert.alert("Google sign-in error", JSON.stringify(response));
      }
    }
    handleResponse();
  }, [response]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to Dovii</Text>

      <TouchableOpacity
        disabled={!request || loading}
        onPress={() => promptAsync({ useProxy: true })}
        style={[styles.button, (!request || loading) && { opacity: 0.6 }]}
      >
        <Image source={{ uri: "https://developers.google.com/identity/images/g-logo.png" }} style={styles.icon} />
        <Text style={styles.btnText}>Sign in with Google</Text>
      </TouchableOpacity>

      {loading && <ActivityIndicator style={{ marginTop: 18 }} color={colors.primary} />}
      <Text style={styles.note}>Using Expo proxy for OAuth (Expo Go). Redirect: {REDIRECT_URI}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white", alignItems: "center", justifyContent: "center", padding: 20 },
  title: { fontSize: 28, fontWeight: "800", color: colors.primary, marginBottom: 18 },
  button: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 12, borderRadius: 8, elevation: 3 },
  icon: { width: 28, height: 28, marginRight: 10 },
  btnText: { fontWeight: "700", fontSize: 16 },
  note: { marginTop: 14, color: "#666", textAlign: "center" }
});
