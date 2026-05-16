import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView as RNSafeAreaView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, FontFamily } from '@/constants/theme';

import { Step1Type }     from '@/features/host/add-listing/Step1Type';
import { Step2Location } from '@/features/host/add-listing/Step2Location';
import { Step3Amenities }from '@/features/host/add-listing/Step3Amenities';
import { Step4Details }  from '@/features/host/add-listing/Step4Details';
import { Step5Photos }   from '@/features/host/add-listing/Step5Photos';
import { Step6Review }   from '@/features/host/add-listing/Step6Review';
import { StepNav }       from '@/features/host/add-listing/StepNav';
import { useAddListing } from '@/features/host/add-listing/useAddListing';
import type { WizardState, LocationForm, DetailsForm } from '@/features/host/add-listing/types';
import { TOTAL_STEPS } from '@/features/host/add-listing/types';

const INIT: WizardState = {
  type: '',
  location: '',
  guests: 1,
  amenities: [],
  title: '',
  description: '',
  pricePerNight: 0,
  pricingTiers: [],
  photos: [],
};

export default function AddListingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [wizard, setWizard] = useState<WizardState>(INIT);
  const scrollRef = useRef<ScrollView>(null);

  // Validators injected by form steps (Step 2 & 4)
  const step2Validate = useRef<(() => Promise<boolean>) | null>(null);
  const step4Validate = useRef<(() => Promise<boolean>) | null>(null);

  const { isSubmitting, submit } = useAddListing(wizard);

  // ── can advance? ─────────────────────────────────────────────────────────────

  const canNext = (() => {
    switch (step) {
      case 1: return wizard.type !== '';
      case 2: return true; // validated on Next click
      case 3: return wizard.amenities.length > 0;
      case 4: return true; // validated on Next click
      case 5: return true; // photos optional but we allow proceeding
      case 6: return true;
      default: return true;
    }
  })();

  // ── navigation ───────────────────────────────────────────────────────────────

  const goNext = useCallback(async () => {
    // Steps with form validation
    if (step === 2 && step2Validate.current) {
      const ok = await step2Validate.current();
      if (!ok) return;
    }
    if (step === 4 && step4Validate.current) {
      const ok = await step4Validate.current();
      if (!ok) return;
    }

    if (step === TOTAL_STEPS) {
      await submit();
      return;
    }
    setStep((s) => s + 1);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [step, submit]);

  const goPrev = useCallback(() => {
    setStep((s) => Math.max(1, s - 1));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  // ── partial updaters ──────────────────────────────────────────────────────────

  const patch = useCallback((partial: Partial<WizardState>) => {
    setWizard((prev) => ({ ...prev, ...partial }));
  }, []);

  // ── render step content ───────────────────────────────────────────────────────

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Step1Type
            value={wizard.type}
            onChange={(type) => patch({ type })}
          />
        );
      case 2:
        return (
          <Step2Location
            defaultValues={{ location: wizard.location, guests: wizard.guests }}
            onChange={(data: LocationForm) => patch(data)}
            onFormReady={(fn) => { step2Validate.current = fn; }}
          />
        );
      case 3:
        return (
          <Step3Amenities
            selected={wizard.amenities}
            onChange={(amenities) => patch({ amenities })}
          />
        );
      case 4:
        return (
          <Step4Details
            defaultValues={{
              title: wizard.title,
              description: wizard.description,
              pricePerNight: wizard.pricePerNight,
            }}
            pricingTiers={wizard.pricingTiers}
            onChange={(data: DetailsForm) => patch(data)}
            onTiersChange={(pricingTiers) => patch({ pricingTiers })}
            onFormReady={(fn) => { step4Validate.current = fn; }}
          />
        );
      case 5:
        return (
          <Step5Photos
            photos={wizard.photos}
            onChange={(photos) => patch({ photos })}
          />
        );
      case 6:
        return <Step6Review wizard={wizard} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* ── Toolbar ── */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>New Listing</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* ── Step nav (progress + buttons) ── */}
      <StepNav
        currentStep={step}
        canNext={canNext}
        isSubmitting={isSubmitting}
        onNext={goNext}
        onPrev={goPrev}
      />

      {/* ── Step content ── */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {renderStep()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarTitle: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },

  scroll: { flex: 1 },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
});
