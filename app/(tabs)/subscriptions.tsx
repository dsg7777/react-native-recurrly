import SubscriptionCard from "@/components/SubscriptionCard";
import { colors } from "@/constants/theme";
import { useSubscriptions } from "@/lib/subscriptions-context";
import { styled } from "nativewind";
import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

const SEARCHABLE_FIELDS = ["name", "category", "plan", "billing", "status", "paymentMethod"] as const;

const matchesQuery = (subscription: Subscription, query: string) =>
  SEARCHABLE_FIELDS.some((field) => subscription[field]?.toLowerCase().includes(query));

const Subscriptions = () => {
  const { subscriptions } = useSubscriptions();
  const [query, setQuery] = useState("");
  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSubscriptions = useMemo(
    () =>
      normalizedQuery
        ? subscriptions.filter((subscription) => matchesQuery(subscription, normalizedQuery))
        : subscriptions,
    [subscriptions, normalizedQuery]
  );

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="subs-title">Subscriptions</Text>

      <View className="subs-search">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search subscriptions"
          placeholderTextColor={colors.mutedForeground}
          className="subs-search-input"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="never"
          accessibilityLabel="Search subscriptions"
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => setQuery("")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Text className="subs-search-clear">Clear</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={filteredSubscriptions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedSubscriptionId === item.id}
            onPress={() =>
              setExpandedSubscriptionId((currentId) => (currentId === item.id ? null : item.id))
            }
          />
        )}
        extraData={expandedSubscriptionId}
        ItemSeparatorComponent={() => <View className="h-4" />}
        ListEmptyComponent={
          <Text className="home-empty-state">
            {normalizedQuery ? `No subscriptions match "${query.trim()}".` : "No subscriptions yet."}
          </Text>
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-30"
      />
    </SafeAreaView>
  );
};

export default Subscriptions;
