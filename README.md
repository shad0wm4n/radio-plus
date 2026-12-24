# Radio+ TV 2.3

Android TV projekt, 24. 12. 2026. Package si.radioplus.tv, versionCode 6,
versionName 2.3. Namenjen TCL, Sony Bravia in Android TV boxu. Uporablja obstoječi
spletni Radio+ na https://slo-radio.netlify.app/; **najprej objavi Radio+ 3.8.0**.
Ni ExoPlayer, ni novega zvočnega pogona.

## Namestitev z GitHub Actions (brez Android Studia)

1. Razpakiraj ta ZIP. V obstoječem repozitoriju shad0wm4n/radio-plus odpri
   **Code → Add file → Upload files**. Povleci vse datoteke in mape iz razpakiranega
   projekta (ne ZIP-a in ne nadrejene mape). Commit v main.
2. Preveri, da so na korenu app/, build.gradle, settings.gradle in gradle.properties.
   Zelo pomembno: odpri .github/workflows/build-apk.yml in preveri, da prva
   vrstica piše name: Izdelaj Radio Plus TV 2.3 APK.
   Če skrita mapa .github ni bila naložena, pojdi na to datoteko v GitHubu,
   klikni svinčnik (Edit), zamenjaj vsebino z datoteko iz novega ZIP-a in Commit.
3. Pojdi na **Actions → Izdelaj Radio Plus TV 2.3 APK**. Če se ne sproži sama,
   uporabi **Run workflow → main → Run workflow**.
4. Po uspešnem zelenem teku klikni ta tek in spodaj **Artifacts**.
   Prenesi Radio_Plus_TV_2.3_APK, razpakiraj in najdi app-debug.apk.
   Preimenuj ga v Radio_Plus_TV_2.3.apk.
5. **Code → Releases → Draft a new release** (ali Create a new release).
   Nov tag 2.3 (Create new tag), release title Radio+ TV 2.3.
   Pripni prej razpakirani APK, ne ZIP-a in ne samodejnega Source code.zip.
   Publish release, če želiš objavo. To narediš sam.
6. Z desnim klikom na ime APK v Assets kopiraj dejanski naslov povezave.
   Na TV ga vpiši v Downloader ali uporabi svojo kratko Downloader povezavo,
   preusmerjeno na novo datoteko. Namesti in odpri aplikacijo.

APK v tem ZIP-u ni: izdela ga GitHub Actions.
Če Android zavrne nadgradnjo zaradi drugega podpisnega ključa debug APK-ja,
ne briši stare aplikacije brez premisleka. Odstranitev lahko izbriše priljubljene
in lokalne nastavitve na TV. Za posodobitve brez brisanja je potreben isti
podpisni ključ; prisotnost prejšnjega ključa ni bila potrjena.

## Daljinec

- Puščice: med postajami v 2 stolpcih po 5. Na zgornjem/spodnjem robu tudi na drugo stran.
- CH+/CH−: naslednja/prejšnja stran.
- OK na postaji: predvajaj oziroma pavza.
- Drži OK vsaj 650 ms (ali MENU): dodaj/odstrani priljubljeno.
- Levo iz prvega stolpca: spodnji gumbi Priljubljene, Vse postaje, Države.
- Puščice in OK: izbira države. Slovenija privzeto, zadnja izbira se shrani.
- Na seznamu je ura desno spodaj; v celozaslonskem pogledu desno zgoraj.
- Po 60 s brez uporabe tipk, med aktivnim predvajanjem: celozaslonski pogled.
- V celozaslonskem pogledu: ↑/↓ svetlost od 10 % do 100 % v korakih 10 %;
  nastavljena je programska zatemnitev, ne strojna nastavitev osvetlitve TV.
  Začetno je svetlost 70 % (30 % zatemnitve). Nastavitev se shrani.
  OK: pavza/predvajaj. Levo/desno ali BACK: nazaj na seznam.
- Glasnost: običajni tipki na TV.
- BACK dvakrat s seznama: izhod.

## Kaj je vključeno

Maksimalna naslovnica: 600 x 600 CSS px v običajnem Full HD pogledu,
v celozaslonskem pogledu največ, kolikor dopušča zaslon. Namenoma se prilagodi
manjšim zaslonom. Naslovnice imajo prednost le na levi in fullscreen; kartice
vedno prikazujejo logotip radia. Večji logotipi, osnovni naziv + podnaziv, zvezdice
in statičen rdeč LIVE samo na postaji, ki igra. En simulirani equalizer pod
naslovnico; dinamično, zatemnjeno ozadje iz slike v fullscreen. 5-minutni diskretni
premik vsebine v fullscreen zmanjša statične elemente, ni pa jamstvo proti burn-in.
Nova popolnoma zapolnjena adaptivna Android ikona, brez dodatnega belega okvirja.
Navodila so odstranjena iz samega TV zaslona, Moje postaje niso ločen TV zavihek.

Vrstni red SI: 11 izbranih osnovnih programov najprej, potem ostali po imenu.
Tujina: priljubljenost po kliku v imeniku, ne uradna poslušanost.
Priljubljene: obstoječi vrstni red in neodvisnost od države.
Pri postajah brez kompatibilnega HTTPS neposrednega vira je prikazan »–«;
pritisk OK pokaže obvestilo. Nobena unikatna postaja iz nove zbirke ni izgubljena.

## Pomembno — zvok in ohranjevalnik zaslona

Med aktivnim predvajanjem v ospredju se nastavi KEEP_SCREEN_ON, da se sistemski
ohranjevalnik ne bi zagnal. Aplikacija ima svoj celozaslonski pogled ter preneha
izrisovati veliki skriti spletni seznam in animacije v ozadju.
Ko pritisneš HOME, Android prevzame upravljanje aplikacije in CPU-ja.
Ker predvajalnik ostaja WebView, ni zagotovila, da je cukanje zvoka na HOME
odpravljeno. Prehod na Media3/ExoPlayer in foreground media service bi bila ločena
sprememba zvočnega pogona, ki je nismo izvedli.

Preverjena je JS sintaksa, Android XML in TV uporabniški vmesnik v Chromiumu
z lokalnimi, simuliranimi podatki. Android SDK/Gradle v trenutnem okolju
ni na voljo; dejanski APK mora izdelati Actions in ga je treba preveriti na TV.
