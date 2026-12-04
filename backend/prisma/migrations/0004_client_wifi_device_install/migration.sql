-- Login do cliente no app e identificação do aparelho sem MAC.

-- AlterTable
-- Senha do Wi-Fi do cliente, guardada como hash bcrypt (nunca a senha pura).
-- Fica opcional porque os clientes já cadastrados ainda não têm senha.
ALTER TABLE "clientes" ADD COLUMN     "senha_wifi_hash" VARCHAR(255);

-- AlterTable
-- O iPhone e o Android 10+ não deixam nenhum app ler o MAC real.
-- O app passa a mandar um id_instalacao (código gerado na instalação)
-- e o MAC vira opcional (pode vir depois pelo roteador, via TR-069).
ALTER TABLE "dispositivos" ADD COLUMN     "id_instalacao" VARCHAR(64),
ALTER COLUMN "mac_address" DROP NOT NULL;

-- CreateIndex
-- Um mesmo id_instalacao não se repete dentro do provedor
CREATE UNIQUE INDEX "dispositivos_id_provedor_id_instalacao_key" ON "dispositivos"("id_provedor", "id_instalacao");
