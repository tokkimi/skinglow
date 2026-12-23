# Skin Glow Geneva

Site et administration du cabinet Skin Glow (Chêne-Bourg, Genève). Next.js, Supabase, Vercel.

- **Site** : accueil, soins (une fiche complète par soin), Skin Scanner, rendez-vous, contact et plan, CGV, conditions d’utilisation, confidentialité, mentions légales.
- **Admin** (`/admin`) : tableau de bord, rendez-vous, clientes, comptabilité, soins et prix, réglages.
- **Contenu** : `src/content/soins.ts` (fiches), `src/content/skin-scan.ts` (textes du scanner).
- **Base** : `supabase/schema.sql`, rejouable. Tout est dans le schéma privé `sg`, atteint par la seule fonction `sg_api` avec le secret du serveur.
- **Réglages techniques** : voir `.env.example`. Sans base, l’admin tourne en démonstration avec des données fictives et la réservation passe par WhatsApp.
- **Vérifications** : `npm run typecheck` et `npm test`.

## Mise en route

1. Dans Vercel, onglet Storage du projet, créer une base Supabase, région Zurich.
2. Exécuter `supabase/schema.sql`, puis enregistrer l’empreinte SHA-256 de `APP_SECRET` dans `sg.secret`.
3. Créer la ligne `sg.admin` avec l’empreinte SHA-256 d’un code d’activation, puis ouvrir `/admin/connexion?activation=<code>` pour choisir le mot de passe.
4. Renseigner `CRON_SECRET`, puis les clés e-mail, Google et WhatsApp quand elles sont prêtes.
5. Le jour du lancement, mettre `SITE_INDEXABLE` à `1`.
