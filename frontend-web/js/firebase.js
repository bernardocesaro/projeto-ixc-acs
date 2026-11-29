// Configuração do Firebase do projeto IXC ACS.
// O login dos operadores (e-mail e senha) é feito no Firebase Auth;
// depois o backend confere o token do Firebase em todas as rotas.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

// firebaseConfig do app Web do projeto (projetoaplicadoixcacs2026), copiado de:
// Firebase Console > Configurações do projeto > Seus apps > app Web (</>) > firebaseConfig.
// Esses valores são públicos (vão para o navegador), não é segredo como o .env do backend.
const firebaseConfig = {
    apiKey:            "AIzaSyAsrqJ0vWeKdMBFAl4AI2r9mXxJmwiWsfI",
    authDomain:        "projetoaplicadoixcacs2026.firebaseapp.com",
    projectId:         "projetoaplicadoixcacs2026",
    storageBucket:     "projetoaplicadoixcacs2026.firebasestorage.app",
    messagingSenderId: "501351890653",
    appId:             "1:501351890653:web:c8969d30f2ad3ac267a534",
    measurementId:     "G-H3D8ME6NH1"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
