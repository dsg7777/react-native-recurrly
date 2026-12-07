import { useAuth, useUser } from "@clerk/expo";
import { styled } from "nativewind";
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

const Settings = () => {
  const { signOut } = useAuth();
  const { user } = useUser();

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="list-title">Settings</Text>

      <View className="mt-6 gap-1">
        <Text className="auth-label">Signed in as</Text>
        <Text className="auth-footer-text">{user?.primaryEmailAddress?.emailAddress}</Text>
      </View>

      <Pressable className="auth-button-secondary mt-8" onPress={() => signOut()} accessibilityRole="button">
        <Text className="auth-button-secondary-text">Sign out</Text>
      </Pressable>
    </SafeAreaView>
  )
}

export default Settings
