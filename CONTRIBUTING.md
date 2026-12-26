# Git Branch & CI/CD Akışı (KIZIL GECE)

## Branch Kuralları

- `master` — **Canlı sürüm (Render otomatik deploy).** Doğrudan geliştirme ve push yapılmaz.
- `backup/pre-gothic-41c2b13` — Eski tasarım yedeği. **Silinmez, değiştirilmez.**
- Yeni işler `master` üzerinden amacına uygun bir dala açılarak yapılır:
  - `feat/<konu>` — Yeni özellik
  - `fix/<konu>` — Hata / gizlilik düzeltmesi
  - `refactor/<konu>` — Kod düzenleme
  - `chore/<konu>` — CI/CD, doküman, ayar
  - `hotfix/<konu>` — Canlıdaki acil düzeltme

## Geliştirme → Yayın (CI/CD) Akışı

1. Güncel `master`'dan yeni dal aç:
   ```bash
   git checkout master
   git pull origin master
   git checkout -b fix/kisa-aciklama
   ```
2. Değişiklikleri küçük, anlamlı commit'lerle yap (`feat:`, `fix:`, `test:`, `chore:` önekleriyle).
3. Yerelde testleri çalıştır:
   ```bash
   npm test
   ```
4. Dalı GitHub'a gönder ve `master`'a karşı **Pull Request (PR)** aç.
5. **GitHub Actions CI** (`.github/workflows/ci.yml`) otomatik olarak sözdizimi kontrollerini ve `npm test` paketini çalıştırır. Yeşil olmadan merge edilmez.
6. Merge / canlıya alma öncesinde aktif oda olup olmadığını kontrol et:
   - https://kizil-gece.onrender.com/health
7. Kullanıcı onayından sonra PR `master`'a birleştirilir ve Render otomatik deploy alır.

## Önerilen GitHub Branch Protection (Repo Ayarı)

GitHub → **Settings → Branches → Add branch protection rule** (`master` için):
- **Require a pull request before merging**
- **Require status checks to pass before merging** → `Syntax & Tests`
- **Do not allow bypassing the above settings** (isteğe bağlı)
