import { LoadingOverlay } from '@/components/LoadingOverlay';
import useAuth from '@/hooks/useAuth';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

export default function Registration() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const router = useRouter();
  const auth = useAuth();

  const onPressCreateAcc = async () => {


    try {
      if (emailRegex.test(email) && name && password) {
        console.log('Попытка создания аккаунта для:', email);
        setIsLoading(true);
        const response = await sendData();
        console.log('Результат отправления данных регистрации:', response);
        setIsLoading(false);
        if (response) {
          // Выключаем загрузку ПЕРЕД переходом
          router.push({
            pathname: '/auth/CodeFromEmail',
            params: { email: email, fullName: name }
          });
        } else {
          setIsLoading(false);
          alert('Не удалось отправить данные.');
        }
      } else {
        alert('Неправильный заполнены данные');
      }
    } catch (err) {
      setIsLoading(false);
      console.error('Ошибка в onPressCreateAcc:', err);
      alert('Произошла ошибка при соединении с сервером');
    }
  }
  const onPressToLogin = () => {
    router.push('/auth/Login');
  }
  const sendData = async () => {
    try {
      const response = await auth.sendAuthData(email, password, name);
      return response;
    } catch (err) {
      console.log('Error from sendData: ' + err);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <LoadingOverlay visible={isLoading} message='Создаем аккаунт...' />
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.inner}
        >
          {/* Логотип */}
          <Text style={styles.logo}>искра.</Text>

          {/* Заголовок */}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Создать аккаунт</Text>
            <Text style={styles.subtitle}>
              Делись картинами, музыкой и текстами.{'\n'}Здесь ждут твой талант.
            </Text>
          </View>

          {/* Форма */}
          <View style={styles.formContainer}>
            {/* Поле: Имя */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Имя</Text>
              <TextInput
                style={styles.input}
                placeholder="Как тебя зовут?"
                placeholderTextColor="#9CA3AF"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Почта</Text>

              <TextInput
                style={styles.input}
                placeholder="Введи почту"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>


            {/* Поле: Пароль */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Пароль</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Не менее 8 символов"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={22}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Кнопка Создать аккаунт */}
            <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8} onPress={() => onPressCreateAcc()} disabled={isLoading}>
              <Text style={styles.primaryButtonText}>Создать аккаунт</Text>
            </TouchableOpacity>

            {/* Соглашение */}
            <Text style={styles.termsText}>
              Создавая аккаунт, ты принимаешь{'\n'}
              <Text style={styles.linkText}>Условия использования</Text> и{' '}
              <Text style={styles.linkText}>Политику конфиденциальности</Text>
            </Text>
          </View>

          {/* Футер */}
          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>
              Уже есть аккаунт? <Text style={styles.linkText} onPress={() => onPressToLogin()}>Войти</Text>
            </Text>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  logo: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: -0.5,
    marginTop: 8,
  },
  headerContainer: {
    marginTop: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 22,
  },
  formContainer: {
    marginTop: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  passwordContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeIcon: {
    position: 'absolute',
    right: 14,
    padding: 4,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    elevation: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  termsText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 16,
  },
  footerContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: '#64748B',
  },
  linkText: {
    color: '#2563EB',
    fontWeight: '600',
  },
});