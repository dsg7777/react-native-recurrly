import CreateSubscriptionModal from "@/components/CreateSubscriptionModal";
import ListHeading from "@/components/ListHeading";
import SubscriptionCard from "@/components/SubscriptionCard";
import UpcomingSubscriptionCard from "@/components/UpcomingSubscriptionCard";
import { HOME_BALANCE, HOME_USER, UPCOMING_SUBSCRIPTIONS } from "@/constants/data";
import { icons } from "@/constants/icons";
import images from "@/constants/images";
import "@/global.css";
import { formatCurrency } from "@/lib/utils";
import { posthog } from "@/lib/posthog";
import { useSubscriptions } from "@/lib/subscriptions-context";
import dayjs from "dayjs";
import { styled } from "nativewind";
import { useState } from "react";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

export default function App() {

  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<string | null>(null);
  const { subscriptions, addSubscription } = useSubscriptions();
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

  const handleCreateSubscription = (subscription: Subscription) => {
    addSubscription(subscription);
    posthog?.capture("subscription_created", {
      subscription_id: subscription.id,
      subscription_name: subscription.name,
      billing: subscription.billing,
      category: subscription.category ?? null,
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-background p-5">

        <FlatList
        ListHeaderComponent={(
               <><View className="home-header">
              <View className="home-user">
                <Image source={images.avatar} className="home-avatar" />
                <Text className="home-user-name">{HOME_USER.name}</Text>

              </View>

              <Pressable
                onPress={() => setIsCreateModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Add subscription"
                hitSlop={8}
              >
                <Image source={icons.add} className="home-add-icon" />
              </Pressable>

            </View><View className="home-balance-card">
                <Text className="home-balance-label">Balance</Text>

                <View className="home-balance-row">
                  <Text className="home-balance-amount">{formatCurrency(HOME_BALANCE.amount)}</Text>

                  <Text className="home-balance-date"> {dayjs(HOME_BALANCE.nextRenewalDate).format("MM/DD")}</Text>

                </View>

              </View>
              
              <View className = "mb-5">
                
                <ListHeading title="Upcoming" />

                <FlatList data={UPCOMING_SUBSCRIPTIONS} renderItem={({ item }) => (<UpcomingSubscriptionCard {...item} />)}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  ListEmptyComponent={<Text className="home-empty-state">No upcoming renewals yet.</Text>} />
              </View>
              
                    <ListHeading title="All Subscriptions"/>
              </>
        )}

        data={subscriptions} 
        keyExtractor={(item) => item.id}
        renderItem={({item}) => (
          <SubscriptionCard 
            {...item}
            expanded={expandedSubscriptionId === item.id}
            onPress={() => {
              posthog?.capture("subscription_card_toggled", {
                subscription_id: item.id,
                subscription_name: item.name,
                billing: item.billing,
                action: expandedSubscriptionId === item.id ? "collapsed" : "expanded",
              });
              setExpandedSubscriptionId((currentId) => (currentId === item.id ? null : item.id));
            }}
          />
          )}

          extraData={expandedSubscriptionId}
          ItemSeparatorComponent={() => <View className ="h-4"/>}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text className="home-empty-state">No subscriptions yet.</Text>}
          contentContainerClassName="pb-30"

          />

        <CreateSubscriptionModal
          visible={isCreateModalVisible}
          onClose={() => setIsCreateModalVisible(false)}
          onCreate={handleCreateSubscription}
        />

    </SafeAreaView>

  );
}