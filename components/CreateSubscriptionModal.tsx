import clsx from "clsx";
import dayjs from "dayjs";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { icons } from "@/constants/icons";
import { colors } from "@/constants/theme";

type Frequency = "Monthly" | "Yearly";

const FREQUENCIES: Frequency[] = ["Monthly", "Yearly"];

const CATEGORIES = [
  "Entertainment",
  "AI Tools",
  "Developer Tools",
  "Design",
  "Productivity",
  "Cloud",
  "Music",
  "Other",
] as const;

type Category = (typeof CATEGORIES)[number];

const CATEGORY_COLORS: Record<Category, string> = {
  Entertainment: "#f7c6c7",
  "AI Tools": "#b8d4e3",
  "Developer Tools": "#e8def8",
  Design: "#f5c542",
  Productivity: "#c9e4ca",
  Cloud: "#cde7f0",
  Music: "#b8e8d0",
  Other: "#f6eecf",
};

type CreateSubscriptionModalProps = {
  visible: boolean;
  onClose: () => void;
  onCreate: (subscription: Subscription) => void;
};

const CreateSubscriptionModal = ({ visible, onClose, onCreate }: CreateSubscriptionModalProps) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("Monthly");
  const [category, setCategory] = useState<Category>("Other");

  const trimmedName = name.trim();
  const parsedPrice = Number.parseFloat(price.replace(",", "."));
  const isValid = trimmedName.length > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0;

  const resetForm = () => {
    setName("");
    setPrice("");
    setFrequency("Monthly");
    setCategory("Other");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = () => {
    if (!isValid) return;

    const now = dayjs();
    const renewal = now.add(1, frequency === "Monthly" ? "month" : "year");

    onCreate({
      id: `${trimmedName.toLowerCase().replace(/\s+/g, "-")}-${now.valueOf()}`,
      name: trimmedName,
      price: Math.round(parsedPrice * 100) / 100,
      currency: "USD",
      frequency,
      category,
      status: "active",
      startDate: now.toISOString(),
      renewalDate: renewal.toISOString(),
      icon: icons.wallet,
      billing: frequency,
      color: CATEGORY_COLORS[category],
    });

    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="modal-overlay">
          <Pressable className="flex-1" onPress={handleClose} accessibilityLabel="Dismiss" />

          <View className="modal-container">
            <View className="modal-header">
              <Text className="modal-title">New Subscription</Text>
              <Pressable
                className="modal-close"
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
              >
                <Text className="modal-close-text">✕</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerClassName="modal-body pb-10" keyboardShouldPersistTaps="handled">
              <View className="auth-field">
                <Text className="auth-label">Name</Text>
                <TextInput
                  className="auth-input"
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Netflix"
                  placeholderTextColor={colors.mutedForeground}
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>

              <View className="auth-field">
                <Text className="auth-label">Price</Text>
                <TextInput
                  className="auth-input"
                  value={price}
                  onChangeText={setPrice}
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                />
              </View>

              <View className="auth-field">
                <Text className="auth-label">Frequency</Text>
                <View className="picker-row">
                  {FREQUENCIES.map((option) => {
                    const active = frequency === option;
                    return (
                      <Pressable
                        key={option}
                        className={clsx("picker-option", active && "picker-option-active")}
                        onPress={() => setFrequency(option)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text className={clsx("picker-option-text", active && "picker-option-text-active")}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="auth-field">
                <Text className="auth-label">Category</Text>
                <View className="category-scroll">
                  {CATEGORIES.map((option) => {
                    const active = category === option;
                    return (
                      <Pressable
                        key={option}
                        className={clsx("category-chip", active && "category-chip-active")}
                        onPress={() => setCategory(option)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text className={clsx("category-chip-text", active && "category-chip-text-active")}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                className={clsx("auth-button", !isValid && "auth-button-disabled")}
                onPress={handleSubmit}
                disabled={!isValid}
                accessibilityRole="button"
                accessibilityState={{ disabled: !isValid }}
              >
                <Text className="auth-button-text">Add Subscription</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default CreateSubscriptionModal;
