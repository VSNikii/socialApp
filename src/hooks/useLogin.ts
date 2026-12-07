

export default function useLogin() {

    const sendLoginData = async (email: string, password: string) => {
        try {
            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/login` as any, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await response.json();
            console.log('Ответ сервера: ' + response.status + data.message);
            alert(data.message);
            return response.ok
        }
        catch (err) {
            console.error("Ошибка " + err);
            return false;
        }
    }
    return { sendLoginData }

}
