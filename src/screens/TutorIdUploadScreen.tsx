
import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { pickTutorIdFromGallery, takeTutorIdPhoto } from '../services/pickTutorId';
import { uploadTutorId } from '../services/uploadTutorId';

export default function TutorIdUploadScreen() {
  const [idUri, setIdUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleGallery = async () => {
    const uri = await pickTutorIdFromGallery();
    if (uri) setIdUri(uri);
  };

  const handleCamera = async () => {
    const uri = await takeTutorIdPhoto();
    if (uri) setIdUri(uri);
  };

  const handleSubmit = async () => {
    if (!idUri) return;
    try {
      setUploading(true);
      await uploadTutorId(idUri);
      Alert.alert('Success', 'Your ID was uploaded.');
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upload your Tutor ID</Text>
      <Text style={styles.subtitle}>
        Take a clear photo or choose one from your gallery.
      </Text>

      {idUri ? (
        <Image source={{ uri: idUri }} style={styles.preview} resizeMode="contain" />
      ) : (
        <View style={[styles.preview, styles.placeholder]}>
          <Text style={styles.placeholderText}>No ID selected yet</Text>
        </View>
      )}

      <View style={styles.row}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleCamera}>
          <Text style={styles.secondaryText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleGallery}>
          <Text style={styles.secondaryText}>Choose from Gallery</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.primaryBtn, (!idUri || uploading) && styles.disabled]}
        onPress={handleSubmit}
        disabled={!idUri || uploading}
      >
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryText}>Submit ID</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#555', marginBottom: 20 },
  preview: { width: '100%', height: 200, borderRadius: 12, marginBottom: 20 },
  placeholder: {
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: { color: '#888' },
  row: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  secondaryBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4a6cf7',
    alignItems: 'center',
  },
  secondaryText: { color: '#4a6cf7', fontWeight: '600' },
  primaryBtn: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#4a6cf7',
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
});