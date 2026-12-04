// Seed de desenvolvimento: cria um provedor e um operador ADMIN de teste
// e dois clientes de teste para conseguirmos testar os logins (web e app).
// O usuário do operador é criado no Firebase Auth (é lá que fica a senha)
// e o operador no nosso banco é ligado a ele pelo firebase_uid.
// Pode rodar mais de uma vez: reaproveita o usuário do Firebase e o
// upsert não duplica os registros.
require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("../src/database/prisma");
const { getFirebaseAuth } = require("../src/config/firebase");

// Busca o usuário no Firebase pelo e-mail; se não existir, cria
async function getOrCreateFirebaseUser(email, password, displayName) {
    const auth = getFirebaseAuth();

    try {
        return await auth.getUserByEmail(email);
    } catch (error) {
        if (error.code !== "auth/user-not-found") {
            throw error;
        }

        return await auth.createUser({ email, password, displayName });
    }
}

async function main() {
    const provider = await prisma.provider.upsert({
        where: {
            cnpj: "00000000000191"
        },
        update: {},
        create: {
            name:     "Provedor Teste",
            cnpj:     "00000000000191",
            ipRanges: ["192.168.0.0/16"]
        }
    });

    const email    = process.env.SEED_ADMIN_EMAIL    || "admin@provedorteste.com";
    const password = process.env.SEED_ADMIN_PASSWORD || "admin123";
    const name     = "Administrador Teste";

    const firebaseUser = await getOrCreateFirebaseUser(email, password, name);

    const operator = await prisma.operator.upsert({
        where: {
            login: email
        },
        update: {
            firebaseUid: firebaseUser.uid
        },
        create: {
            providerId:  provider.id,
            name,
            login:       email,
            firebaseUid: firebaseUser.uid,
            accessLevel: "ADMIN"
        }
    });

    // Clientes de teste para o login do app mobile (usuário e senha do Wi-Fi).
    // São dois para conseguirmos testar em mais de um celular ao mesmo tempo.
    // Guardamos só o hash da senha, nunca a senha pura.
    const testClients = [
        {
            name:         "Cliente Teste",
            email:        "cliente.teste@provedorteste.com",
            wifiUsername: process.env.SEED_CLIENT_WIFI_USER     || "cliente.teste",
            wifiPassword: process.env.SEED_CLIENT_WIFI_PASSWORD || "wifi1234"
        },
        {
            name:         "Cliente Teste 2",
            email:        "cliente.teste2@provedorteste.com",
            wifiUsername: "cliente.teste2",
            wifiPassword: "wifi5678"
        }
    ];

    const clients = [];

    for (const testClient of testClients) {
        const wifiPasswordHash = await bcrypt.hash(testClient.wifiPassword, 10);

        const client = await prisma.client.upsert({
            where: {
                providerId_wifiUsername: {
                    providerId:   provider.id,
                    wifiUsername: testClient.wifiUsername
                }
            },
            update: {
                wifiPasswordHash
            },
            create: {
                providerId:      provider.id,
                name:            testClient.name,
                email:           testClient.email,
                wifiUsername:    testClient.wifiUsername,
                wifiPasswordHash,
                termsAccepted:   true,
                termsAcceptedAt: new Date()
            }
        });

        clients.push({ client, wifiPassword: testClient.wifiPassword });
    }

    console.log(`Provedor: ${provider.name} (id ${provider.id})`);
    console.log(`Operador: login "${operator.login}" (id ${operator.id}, firebase_uid ${operator.firebaseUid})`);

    for (const { client, wifiPassword } of clients) {
        console.log(`Cliente:  usuário Wi-Fi "${client.wifiUsername}" / senha "${wifiPassword}" (id ${client.id})`);
    }
}

main()
    .catch((error) => {
        console.error("Erro ao rodar o seed: ", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
