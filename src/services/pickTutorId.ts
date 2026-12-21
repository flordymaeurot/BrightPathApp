import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking } from 'react-native';

function showPermissionAlert(message: string, canAskAgain: boolean) {
  Alert.alert(
    'Permission needed',
    message,
    canAskAgain
      ? [{ text: 'OK' }]
      : [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]
  );
}

export async function pickTutorIdFromGallery(): Promise<string | null> {
  const { status, canAskAgain } =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (status !== 'granted') {
    showPermissionAlert('We need photo access to upload your ID.', canAskAgain);
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
  });
  return result.canceled ? null : result.assets[0].uri;
}

export async function takeTutorIdPhoto(): Promise<string | null> {
  const { status, canAskAgain } =
    await ImagePicker.requestCameraPermissionsAsync();

  if (status !== 'granted') {
    showPermissionAlert('We need camera access to take a photo of your ID.', canAskAgain);
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.7,
  });
  return result.canceled ? null : result.assets[0].uri;
}