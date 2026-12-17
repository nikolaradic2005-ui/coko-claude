import * as Haptics from 'expo-haptics';

const safe = (fn: () => Promise<void>) => {
  try {
    void fn().catch(() => undefined);
  } catch {
    // web ili uređaj bez haptika
  }
};

export const hapticLike = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const hapticLight = () => safe(() => Haptics.selectionAsync());
export const hapticCorrect = () =>
  safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const hapticWrong = () =>
  safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
