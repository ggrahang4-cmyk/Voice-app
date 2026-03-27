import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { useState, useEffect } from 'react';

const API_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000';

export default function DashboardScreen() {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCalls();
  }, []);

  const fetchCalls = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/calls`);
      const data = await response.json();
      setCalls(data);
    } catch (error) {
      console.error('Error fetching calls:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recent Calls</Text>
        <Text style={styles.subtitle}>Your AI Receptionist is actively logging calls</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#38bdf8" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={calls}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.caller}>{item.caller_number || 'Unknown Caller'}</Text>
                <Text style={[styles.type, styles.typeNormal]}>
                  Inbound
                </Text>
              </View>
              <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
              
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>TRANSCRIPT / OUTCOME:</Text>
                <Text style={styles.outcome} numberOfLines={3}>{item.transcript || 'No transcript available'}</Text>
              </View>
              
              <TouchableOpacity style={styles.actionButton}>
                <Text style={styles.actionText}>Read Full Transcript</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={{ color: '#94a3b8', textAlign: 'center', marginTop: 40 }}>No calls recorded yet.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 16,
  },
  header: {
    marginBottom: 24,
    marginTop: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 4,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  caller: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  type: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  typeEmergency: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    color: '#fca5a5',
  },
  typeNormal: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    color: '#7dd3fc',
  },
  time: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  summaryBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  outcome: {
    fontSize: 15,
    color: '#cbd5e1',
    lineHeight: 22,
  },
  actionButton: {
    paddingVertical: 8,
  },
  actionText: {
    color: '#38bdf8',
    fontWeight: '600',
    fontSize: 14,
  }
});
