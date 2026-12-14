# Korean / English edition — local review

This work has not been committed, pushed, or deployed. The public site remains unchanged.
The English edition and language controls are enabled only by `_config.english-preview.yml`.
The existing GitHub Pages workflow uses `_config.yml` alone, so it cannot accidentally
enable this preview by building with the normal deployment command.

## Review

- English: http://127.0.0.1:4012/en/?lang=en
- Korean: http://127.0.0.1:4012/?lang=ko
- Professor: http://127.0.0.1:4012/en/members/
- Research: http://127.0.0.1:4012/en/research/
- Weekly Insight: http://127.0.0.1:4012/en/weekly-insight/

Run locally:

```sh
bundle install
bundle exec jekyll serve --config _config.yml,_config.english-preview.yml --host 127.0.0.1 --port 4012
```

## Scope and editorial approach

The preview contains 55 English page URLs: the homepage and main/list pages, plus
full English editions of all 21 currently published Weekly Insights. The original
unpublished Insight remains unpublished. Diagnostics and Research Help have no
English copies or automatic redirects, as requested. All links to those sections
are visibly marked “(Korean only)” in the English edition, including dropdown items.
Appointment requests, the appointment viewer, all four conference pages and their
interactive atlases, and both review applications now have English interfaces.
Submitted reviews and original conference program records retain their source
language, with an English explanation. Application snapshots in `_translations/apps`
make the preview independent of sibling repositories. Preview meeting requests and
review changes cannot write to the live backends; existing access controls remain.

The main pages reuse the original templates, illustrations, figures, and source
data. English prose in `_data/english/text.yml` and `_translations/en/` is written
and edited in context, rather than obtained from an automatic translation service.
Research findings, theoretical interpretation, illustrative cases, and proposals
remain explicitly distinguished. References, funding, dates, publication counts,
and original name spellings are preserved. Bibliographic entries remain in their
publication language. Korean PDF downloads and artwork are identified or retained
as originals; this preview does not create translated PDF editions.

## Language selection

- A saved KOR/ENG choice takes priority.
- On a first Korean-route visit, a country-only GeoJS request selects Korean for
  Korea and English elsewhere. No location permission is requested; referrers and
  credentials are omitted. No precise location is requested or stored.
- If that request times out, the primary browser language, then time zone, is used.
- A directly shared English URL stays English for visitors without a saved choice.
- Automated crawlers are not redirected. Language alternates and canonical URLs
  identify the editions independently.
- After scrolling or other interaction, a late country response cannot move the
  visitor to another page.
- Preview pages do not call the production Research Map visit counter.

IP country is approximate and can reflect a VPN or corporate network. The manual
switch is always available. No translation or country-selection feature is
enabled on the public site until the owner approves a publication change.

Country lookup follows the [GeoJS country endpoint](https://www.geojs.io/docs/v1/endpoints/country/).
Browser-language fallback follows [Navigator.languages](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/languages).

## Maintenance and checks

Main-page strings are translated through exact source/English pairs. New or changed
Korean prose needs an English editorial update; it is not silently machine-translated.
New Insights receive a separate file with the same filename in `_translations/en/`.
Keep references in the Korean source; the English edition reuses those records.
Application UI wording is edited in `_data/english/apps.yml` and `conference.yml`.
Regenerate its committed English runtimes with `tools/build_english_apps.cjs`
(Acorn 8 required, optionally located through `ACORN_MODULE`). No compiler or Node
dependency is needed by Jekyll itself. Program titles and author-supplied text are
not passed through a runtime machine translator.

```sh
bundle exec jekyll build --config _config.yml,_config.english-preview.yml
bundle exec ruby tests/test_bilingual_site.rb
node --test tests/language.test.cjs
```

`tests/check_bilingual_browser.cjs` additionally checks country routing, manual
selection, responsive layout, article references, and the lecture network using
a local browser. It submits no forms and blocks production Apps Script requests.

The pre-existing modification in `apps-script/research-map-hits/Code.gs` is unrelated
and has been preserved.
