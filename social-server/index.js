require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;
const transporter = nodemailer.createTransport({
    service: 'mail.ru',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Разрешаем запросы и учим сервер понимать JSON
app.use(cors());
app.use(express.json());

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

pool.on('error', (err, client) => {
    console.error('Непредвиденная ошибка в неактивном клиенте PostgreSQL:', err);
});


async function cleanExpiredVerificationCodes() {
    try {
        const result = await pool.query(`
            DELETE FROM verification_codes
            WHERE created_at <= NOW() - INTERVAL '3 minutes'
        `);
        if (result.rowCount > 0) {
            console.log(`Удалено просроченных кодов: ${result.rowCount}`);

        }
    } catch (err) {
        console.error('Ошибка очистки просроченных кодов:', err);
    }
}

cleanExpiredVerificationCodes();
setInterval(cleanExpiredVerificationCodes, 60_000);



// Настройки подключения к твоей локальной базе данных

// Подключаемся к базе при старте сервера

async function run() {
    try {
        await pool.connect();
        console.log('Connected');


    }
    catch (err) {
        console.error('Error from run ' + err);
    }
}

run();





const sendVerificationEmail = async (email, fullName, verificationCode) => {
    return transporter.sendMail({
        from: `"Приложение Искра" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Код подтверждение регистрации',
        text: `Привет, ${fullName}! Твой код подтверждения для приложения Искра: ${verificationCode}`,
        html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Добро пожаловать в «Искру»! 🔥</h2>
                    <p>Твой код подтверждения регистрации:</p>
                    <h1 style="color: #4F46E5; letter-spacing: 2px;">${verificationCode}</h1>
                    <p>Код действителен в течение короткого времени.</p>
                </div>
            `,
    })
}



// 1. Эндпоинт для получения всех постов (GET)
// app.get('/', async (req, res) => {
//     try {
//         const result = await pool.query('SELECT * FROM posts');
//         return res.json(result.rows);
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ error: 'Ошибка сервера при получении постов' });
//     }
// });
// 2. Эндпоинт для создания нового поста (POST)
app.post('/posts', async (req, res) => {
    console.log('--- ПОЛУЧЕНЫ ДАННЫЕ С МОБИЛКИ ---');
    console.log(req.body); // Печатаем всё, что прислал клиент
    console.log('--------------------------------');

    return res.status(200).json({
        message: 'Пост успешно получен сервером!',
        receivedData: req.body
    });
});




app.post('/auth/register', async (req, res) => {
    try {
        const { email, password, fullName } = req.body;

        if (!email || !password || !fullName) {
            return res.status(400).json({ message: 'Заполните все поля' });
        }
        const saltRounds = 10;

        const queryCheckLogin = `SELECT EXISTS (
  SELECT 1
  FROM users
  WHERE email = $1
) AS email_exists;
`
        const resQueryCheckLogin = await pool.query(queryCheckLogin, [email]);
        if (resQueryCheckLogin.rows[0].email_exists === true) {
            return res.status(400).json({
                message: 'Аккаунт уже зарегистрирован'
            });
        }


        const hashedPasswords = await bcrypt.hash(password, saltRounds);
        const verificationCode = Math.floor(1000 + Math.random() * 9000).toString();
        const values = [email, hashedPasswords, fullName, verificationCode]
        const query = `INSERT INTO verification_codes (email, password, name, code) 
    VALUES ($1, $2, $3, $4)`;
        const result = await pool.query(query, values);
        const resSendEmail = await sendVerificationEmail(email, fullName, verificationCode);

        return res.status(200).json({
            success: true,
            message: 'Код верификации отправлен',
        });




    } catch (err) {
        console.error('Error from post auth: ' + err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
    }



});


app.post('/auth/register/verify-code', async (req, res) => {
    const { code, email } = req.body
    try {
        if (!code || !email) {
            return res.status(400).json({ message: 'Необходимо указать email и код' });
        }





        const checkCodeQuery = `
    SELECT *,
           created_at < NOW() - INTERVAL '3 minutes' AS expired
    FROM verification_codes
    WHERE email = $1
    ORDER BY created_at DESC
    LIMIT 1
`;
        const checkCodeQueryRes = await pool.query(checkCodeQuery, [email]);

        if (checkCodeQueryRes.rowCount === 0) {
            return res.status(400).json({
                message: 'Запрос на регистрацию не найден или уже использован',
            });
        }

        const record = checkCodeQueryRes.rows[0];
        if (record.expired) {
            await pool.query(
                'DELETE FROM verification_codes WHERE email = $1',
                [email]
            );
            return res.status(400).json({
                message: 'Время истекло. Запросите новый код'
            });
        }

        if (String(record.code).trim() !== String(code).trim()) {
            return res.status(400).json({
                message: 'Неверный код подтверждения'
            });
        }
        const insertUserQuery = `
            INSERT INTO users (email, password_hash, nickname) 
            VALUES ($1, $2, $3)
            RETURNING id, email, nickname;
        `;
        const resRenote = await pool.query(insertUserQuery, [record.email, record.password, record.name]);

        const resDel = await pool.query('DELETE FROM verification_codes WHERE email = $1', [email]);
        return res.status(200).json({
            success: true,
            message: 'Регистрация успешно завершена!',
        })

    } catch (err) {
        // 1. Это выведется в терминал (черное окно), где запущен Node.js
        console.error('ПОЛНАЯ ОШИБКА СЕРВЕРА:', err);

        // 2. Это отправится на телефон, чтобы вы увидели причину в alert
        return res.status(500).json({
            message: 'Ошибка сервера: ' + err.message,
            stack: err.stack
        });
    }
})



app.post('/auth/register/resend-code', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Введите email. Email отсутствует',
            })
        }

        const verificationCode = Math.floor(1000 + Math.random() * 9000).toString();
        const queryUpdateCode = `UPDATE verification_codes
SET code = $1,
    created_at = NOW()
WHERE email = $2
RETURNING email, name;
`


        const resQueryUpdateCode = await pool.query(queryUpdateCode, [verificationCode, email])
        const pendingUser = resQueryUpdateCode.rows[0];

        if (resQueryUpdateCode.rowCount === 0) {
            return res.status(400).json({
                message: 'Почта не найдена в таблице временных пользователей.'
            })
        }

        const resSendEmail = await sendVerificationEmail(email, pendingUser.name, verificationCode);


        return res.status(200).json({
            success: true,
            message: 'Код верификации отправлен',
        });


    } catch (err) {
        console.error('Ошибка сервера: ' + err.message);
        return res.status(500).json({
            message: 'Возникла ошибка, при обновлении кода подтверждения!'
        })
    }


})

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;


        if (!email || !password) {
            return res.status(400).json({ message: 'Введите email и пароль' });
        }


        const query = `
    SELECT id, email, password_hash, nickname
    FROM users
    WHERE email = $1
    LIMIT 1
`;

        const result = await pool.query(query, [email]);

        const user = result.rows[0];

        if (!user) {
            return res.status(400).json({
                message: 'Аккаунт c таким email не найден!'
            })
        }
        const passwordMatches = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatches) {
            return res.status(400).json({
                message: 'Неверный пароль!'
            })
        }

        return res.status(200).json({
            success: true,
            message: 'Вход успешно выполнен',
        })


    } catch (err) {
        console.error('Ошибка сервера: ' + err.message);
        return res.status(500).json({
            message: 'Возникла ошибка, при обновлении кода подтверждения!'
        })
    }

})


module.exports = pool;


// Запускаем сервер
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});