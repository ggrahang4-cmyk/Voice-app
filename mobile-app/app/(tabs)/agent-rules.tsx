import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { useState, useEffect } from 'react';

const API_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000';

export default function AgentRulesScreen() {
  const [rule, setRule] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTenant();
  }, []);

  const fetchTenant = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tenant`);
      const data = await response.json();
      if (data && data.system_prompt) {
        setSystemPrompt(data.system_prompt);
      }
    } catch (error) {
      console.error('Error fetching tenant:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRule = async () => {
    if (rule.trim()) {
      const newPrompt = systemPrompt ? `${systemPrompt}\n- ${rule}` : `- ${rule}`;
      setSystemPrompt(newPrompt);
      setRule('');
      
      try {
        await fetch(`${API_BASE_URL}/api/tenant`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ system_prompt: newPrompt })
        });
      } catch (error) {
        console.error('Error updating prompt:', error);
      }
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Agent Brain</Text>
        <Text style={styles.subtitle}>Teach AVA how to handle tricky calls</Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Add a new rule (Extra Instruction)</Text>
        <TextInput 
          style={styles.input}
          placeholder="e.g. Stop offering free estimates..."
          placeholderTextColor="#64748b"
          value={rule}
          onChangeText={setRule}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
        <TouchableOpacity style={styles.button} onPress={handleAddRule}>
          <Text style={styles.buttonText}>+ Teach AVA</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.rulesHeader}>Current Agent Instructions</Text>
      
      {loading ? (
        <ActivityIndicator size="small" color="#38bdf8" />
      ) : (
        <View style={styles.ruleCard}>
          <Text style={styles.ruleText}>{systemPrompt || 'No instructions set yet.'}</Text>
        </View>
      )}
      
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 16,
  },
  header: {
    marginBottom: 32,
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
  inputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 40,
  },
  label: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  input: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    color: '#f8fafc',
    fontSize: 16,
    height: 100,
  },
  button: {
    backgroundColor: '#38bdf8',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: 'bold',
  },
  rulesHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginBottom: 16,
  },
  ruleCard: {
    backgroundColor: 'rgba(56, 189, 248, 0.05)',
    borderLeftWidth: 4,
    borderLeftColor: '#38bdf8',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  ruleText: {
    color: '#e2e8f0',
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
  }
});
