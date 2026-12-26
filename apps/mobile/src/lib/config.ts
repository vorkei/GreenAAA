/* Adresa LOV-DEVIL backendu. Nastav v apps/mobile/.env.local:
     EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:8787   (telefón v rovnakej Wi-Fi ako počítač)
   Bez nastavenia sa použije 10.0.2.2, čo je počítač z pohľadu Android emulátora.
   Do EXPO_PUBLIC_ premenných nikdy nedávaj tajné kľúče: sú súčasťou appky. */
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://10.0.2.2:8787').replace(/\/+$/, '');
