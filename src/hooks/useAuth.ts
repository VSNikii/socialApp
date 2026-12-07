import { ERROR_MESSAGES } from "react-native-reanimated/lib/typescript/css/easing/cubicBezier";


export default function useAuth() {
    const sendAuthData = async (email: string, password: string, fullName: string) => {
        const allPostData = {
            email,
            password,
            fullName
        }
        try {
            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/register` as any, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(allPostData),
            })
            console.log(response.status);

            const data = await response.json();
            console.log("Ответ сервера: " + data.message);
            alert(data.message);

            return response.ok;

        } catch (err) {
            console.error('Ошибка соединения с сервером:', err);
            return false; //
        }
    }
    const sendAuthCode = async (code: any, email: any) => {
        try {
            if (!code) {
                alert('Вы не ввели код подтверждения!');
                return false;
            }
            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/register/verify-code`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, email })
            });
            const data = await response.json();
            console.log("Ответ сервера: " + data.message);
            alert(data.message);
            return response.ok

        } catch (err) {
            console.error('Error from sendAuthCode' + err);
            return false;
        }
    }

    const sendResendCode = async (email: any, fullName: any) => {
        try {
            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/auth/register/resend-code` as any, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = await response.json();
            console.log("Ответ сервера: " + data.message);
            alert(data.message);
            return response.ok

        } catch (err) {
            console.error('Error from sendResendCode' + err);
            return false;
        }
    }


    return { sendAuthData, sendAuthCode, sendResendCode }
}