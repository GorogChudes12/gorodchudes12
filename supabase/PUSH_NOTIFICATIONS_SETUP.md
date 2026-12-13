# Push-уведомления для «Города ЧУДЕС»

## Что уже добавлено
- Кнопка добровольной подписки на главной странице и странице предложений.
- Service worker для показа уведомлений, когда сайт закрыт.
- Таблица подписок и защищённая Supabase Edge Function, которая разрешает отправку только администратору.

## Настройка (обязательна для реальной доставки)
1. Выполнить SQL из `supabase/push-notifications.sql` в Supabase SQL Editor.
2. Сгенерировать VAPID-ключи локально: `npx web-push generate-vapid-keys`.
3. В Supabase Dashboard → Edge Functions создать функцию `send-notifications` и загрузить код из `supabase/functions/send-notifications/index.ts`.
4. В Edge Function secrets добавить `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (например, `mailto:admin@example.com`), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Service role key хранить только в секретах, никогда не в браузере.
5. В `js/push-notifications.js` заменить `PASTE_VAPID_PUBLIC_KEY_HERE` на VAPID public key.
6. Включить push-уведомления в настройках сайта Supabase и развернуть Edge Function.

После настройки кнопка подписки сохранит устройство посетителя. Отправка уведомлений вызывается администраторским клиентом; для автоматической отправки после каждой публикации потребуется связать вызов функции с сохранением контента (см. следующий этап настройки).

Push работает на HTTPS и только после явного согласия посетителя. На iPhone обычно требуется добавить сайт на экран «Домой» и открыть его как веб-приложение.
