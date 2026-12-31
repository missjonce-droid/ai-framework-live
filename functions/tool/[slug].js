// /tool/<slug> for tools without a static SEO shell (imported catalog entries).
// Existing tools keep their static shells. Note: this site's asset pipeline
// answers unknown paths with the homepage at 200 (soft-404), so "asset exists"
// is detected by comparing the response body with the homepage itself, not by
// status alone. Redirects (trailing-slash canonicalization) pass through.
//
// Thin-listing title fix (Nov 1, 2026): listings whose directory description is
// only a category label (or under 40 characters) carry the title
// "Name: Features, Pricing & Alternatives | AI Framework" on pages that show
// none of the three in substance. For those slugs only, the served title is
// softened to "Name | AI Framework" and a dateModified stamp is added. This
// slug list is generated from data/directory-index.json, not edited by hand.
// Rich pages pass through untouched.
const THIN_SLUGS = new Set(["10web", "11x-ai-alice-julian", "15minuteplan-ai", "7shifts-ai", "8th-wall", "a0-dev", "a0-dev-react-native", "aacn-practice-tools", "aaptiv-ai", "abridge", "access-to-insight", "accurig-reallusion", "ada", "ada-health", "adalo", "adcreative-ai", "adobe-lightroom-ai", "adobe-podcast-enhance", "ai-comic-factory", "ai-engineer-summit", "ai-explained", "ai-gov-us", "ai-jobs-list", "ai-jobs-net", "ai-meetups-directory", "ai-or-not", "ai-policy-institute", "ai-tool-guru", "ai2sql", "aider", "aidoc", "aimsun-next", "aiprm", "airbus-skywise", "airtable-ai", "airtable-universe", "aitana-lopez-case-study", "aitoolreport", "aiva", "algoriddim-djay", "alienvault-otx", "allen-brain-atlas", "alpha3d", "alphaflow", "alphafold-3", "alphasense", "alphaxiv", "alternativeto", "altium-ai", "amazon-books", "amazon-q-developer", "amazon-textract", "ambience-healthcare", "amperon", "anaplan-ai", "anatomy-zone", "ancestry-ai", "anduril", "angellist-wellfound", "anifusion", "animaker-ai", "anki-chatgpt", "ansys-ai", "anthropic-prompt-library", "anthrosource", "any-run", "anylogic", "anythingworld", "anyword", "apis-guru", "appfolio-ai", "apple-music", "appmaster", "appsumo", "april", "arcgis-ai", "architectgpt", "arena-simulation", "ariadne-portal", "arkham-intelligence", "arkoai", "ars-technica", "ars-technica-ai", "artbreeder", "arxiv", "arxiv-physics", "arxiv-sanity-lite", "ashby", "askyourpdf", "aspen-plus", "assemblyai", "atomwise", "attio-ai", "audible-ai-narration", "audiogen-meta", "audioreactive-runway", "audioshake", "augmedix", "augury", "auphonic", "autoblogging-ai", "autochartist", "autodesk-ai-revit", "autodesk-alias", "autodesk-civil-3d-ai", "autodesk-construction-cloud", "autodesk-forma", "autodesk-fusion-ai", "autodesk-structural-bridge", "autoentry", "autogen-microsoft", "automation-anywhere", "autopsy", "autoshorts-ai", "awesome-ai-list", "awesome-chatgpt", "awesome-chatgpt-prompts", "awesome-prompts", "aws-open-data", "axios-pro", "axon-body-cam-analytics", "azure-digital-twins", "b12", "ballotpedia", "bannerbear", "barchart-ai", "basedash", "batchleads", "beatoven", "beautiful-ai", "ben-s-bites", "benevolentai", "bens-bites", "bentley-ai-assistant", "bentley-openroads", "betalist", "better-proposals", "betterhelp", "bible-ai", "biblehub", "bidgely", "bigcommerce-ai", "biggerpockets-calculators", "binary-ninja", "bing-places", "biodigital", "biorxiv", "birdnet", "bitly-qr-ai", "blackink-ai", "blackshark-ai", "blinkist-ai", "bloomerang-ai", "bls", "blue-letter-bible", "blue-prism", "boldvoice", "bolt-new", "bookbildr", "boomy", "boords", "booth-ai", "botika", "boundless-ai", "brainfacts", "brandmark", "brex-ai", "bria", "britannica-religion", "british-museum", "browser-use", "browzwear", "bubble-ai", "buffer-ai", "bugcrowd", "buildium-ai", "buildots", "buoy-health", "business-insider-tech", "butterfly-iq-ai", "buzzsumo-ai", "byword", "cadchat", "cadjewel-ai", "cala", "calm", "candid-foundation-directory", "canva-ai", "canva-ai-packaging", "canva-templates", "capterra", "captions", "carbyne", "caredge", "cargpt", "cartesia", "cascadeur", "casetext-cocounsel", "cavalry-ai", "cb-insights", "cdc-data", "cellebrite", "cerebras-inference", "chabad-org-study", "chainalysis", "character-ai", "characterhub", "charisma-ai", "chartgpt", "chatgpt-custom-gm", "chatgpt-gpt-4o-gpt-4-5", "chatgpt-o1", "chatgpt-o3-o3-mini", "chatgpt-plugins-gpts-store", "chatpdf", "cheatography", "chefgpt", "chemcrow", "chorus-zoominfo", "chrome-web-store", "clara", "claude-3-5-haiku", "claude-3-7-sonnet", "claude-code", "claude-computer-use", "claude-opus", "clc-cambridge-corpus", "cleanup-pictures", "clearscope", "cleo", "clickfunnels-ai", "clickup-ai", "climate-fieldview", "climate-trace", "cline", "clo-3d", "clo-virtual-fashion", "clockwise", "cloudbounce", "code-interpreter-chatgpt", "codecademy-ai", "codeformer", "codeium", "codiumai", "cofounderslab", "cognex-vidi", "coingecko-ai", "collov", "coloring-book-ai", "colossyan", "colourlab-ai", "comicgen", "comixify", "comixology", "comparative-political-data", "complete-anatomy-elsevier", "composer-ai", "comsol-multiphysics", "conker", "consensus", "constella", "continue-dev", "contra", "convai", "copernicus-marine", "copilot-money", "copy-ai-social", "copyfolio", "copyleaks", "coqui-xtts", "core", "cortex-xsoar", "costar-ai", "coursebox-ai", "coursera-career", "coursera-live", "craigslist", "crayon", "creatify", "creatopy", "creatorai", "crewai", "crexi", "cronometer", "crowdstrike-charlotte", "crowdstrike-falcon-intel", "crunchbase-ai", "crunchbase-news", "csm-ai", "cube", "cubicasa", "curipod", "cursor-debug", "cutter", "cvpr", "cyanite-ai-tagging", "danelfin", "darkowl", "darktrace", "dashtoon", "dashtoon-manga", "data-gov", "dataiku", "datarobot", "datylon-ai", "dealcheck", "dealfuel", "dealmachine", "dealroom", "debutify-ai", "decktopus", "deepbrain-ai", "deepgram", "deepinfra", "deepl", "deepl-voice", "deeplearning-ai", "deeplearning-ai-prompt-course", "deepmind-wind-prediction", "deepmotion", "deepnote-ai", "deepscribe", "deepseek-china", "deepseek-r1", "deepseek-v3", "deepvariant", "deepware-scanner", "delve-ai", "descartes-labs", "devhints", "devin-swe", "devpost", "diffblue-cover", "diffit", "dishgen", "doaj", "docparser", "docsbot-ai", "docsumo", "document360-ai", "domestika", "donorsearch-ai", "donotpay", "dorik-ai", "dpla", "draftbit", "drata", "dream-textures-blender", "drift", "dubverse", "duetto", "dungeon-alchemist", "duolingo", "duolingo-max", "durable", "earthtime-cmu", "ebird", "ecmwf-copernicus", "ecrett-music", "eduaide-ai", "elai-io", "elastic-security", "electron-cursor", "elevenlabs-dubbing", "elevenlabs-reader", "elevenlabs-sfx", "elicit", "eliseai", "eliseai-leasing", "emastered", "emergent", "emojipedia-ai", "emojis-sh-fal", "endnote-ai", "enformer", "enhancv-ai", "enodo", "ensembl", "esmfold-meta", "etfdb-ai", "ethnologue", "eu-ai-act-official", "eu-open-data-portal", "eventbrite", "expensify-ai", "exploding-topics", "facebook-marketplace", "failory", "familysearch-free", "fathom", "feedhive", "feedzai", "fetcher-ai", "filmustage", "finchat", "fireflies-ai", "firefox-add-ons", "fireworks-ai", "fish-speech", "fishbase", "fisher-center-digital-stage", "fitbod", "fiverr", "flashpoint", "flexclip-ai", "flexsim", "fliki", "flowgpt", "flowrite", "flutterflow-ai", "flux-1", "foodvisor", "forethought", "formula-bot", "fotor-stickers", "fotor-thumbnail-maker", "foyr-neo", "frase", "fred", "fred-st-louis-fed", "freeletics", "freshdesk-freddy", "ftk-imager", "fundraise-up", "futurepedia", "futuretools", "g2", "g2-compare", "galileo-ai", "gemini-2-5-flash", "genei", "genie-ai", "gfpgan", "ghidra-nsa", "ginger", "github-trending", "glass-health", "glassdoor-salaries", "glaze", "glide", "global-e", "global-forest-watch", "godot-copilot-ext", "goldspot-discoveries", "gong", "goodreads", "google-arts-culture", "google-business-profile", "google-cloud-vision", "google-dataset-search", "google-gemini-2-5-pro", "google-notebooklm", "google-prompting-essentials", "google-quantum-ai", "google-scholar", "google-scholar-psych", "google-translate", "google-translate-live", "gpt4all", "gptzero", "grammarly", "granola", "grants-gov", "graphcast-deepmind", "greenhouse", "grok-3-xai", "groq-fast", "h2o-ai", "hacker-news", "hacker-news-whos-hiring", "hackerone", "hailuo-ai-minimax", "halliburton-decisionspace", "harvard-business-cases", "harvey-ai", "have-i-been-pwned", "headspace", "hedra-character-1", "hello-kids-ai", "heygen-video-translate", "hirevue", "hive-moderation", "homestyler-ai", "honey", "hook-line", "hooktheory", "hootsuite-owlywriter", "hoppscotch-ai", "hostinger-ai-builder", "housecanary", "hraf-ehraf", "hubspot-ai", "huckleberry", "hudl-ai", "hugging-face-datasets", "hugging-face-jobs", "huggingchat", "humane-ai-pin", "hunyuan-video", "hybrid-analysis", "ibm-quantum", "icml", "iconify-ai", "iconifyai-com", "icpsr", "ida-pro", "ideogram-2-0", "iep", "ign", "iktos", "illumina-dragen-ai", "imdb", "imdb-tv", "imgflip-ai", "import-ai-jack-clark", "inaturalist-ai-id", "indeed", "indie-hackers", "indiehackers-requests", "inkarnate", "inkgenerator", "insight-timer", "insilico-chemistry42", "insilico-medicine", "instacart-shopper", "instantly-ai", "instructables", "instrumental-ai", "instrumentl", "intelligencex", "intercom-fin", "interior-ai", "internet-archive", "internet-history-sourcebooks", "interview-warmup-google", "interviewing-io", "intigriti", "invideo", "inworld-ai", "inworld-narrative", "ironclad-ai", "isabel", "itch-io", "iubenda-ai", "jan-ai", "jasp", "jasper", "jewelrydesignerpro", "joe-sandbox", "john-deere-ai", "journalist-ai", "jstor", "julius-ai", "jumio", "justwatch", "kaedim", "kaedim-furniture", "kaggle-competitions", "kaggle-datasets", "kaggle-jobs", "kaiku", "kajabi-ai", "kali-linux", "kartra-ai", "kavout", "keeper-tax", "kenhub", "kensho", "kepler-gl", "khanmigo", "khanmigo-khan-academy", "kicad", "kickresume", "kimi-moonshot", "kipsu", "kits-ai", "klap", "klara", "klaviyo-ai", "kling-ai", "kling-ai-1-6", "klue", "koboldcpp", "kompyte", "koyfin-ai", "krea", "krea-sketch", "krisp", "krisp-accent-convert", "kubera", "kudo-ai", "kustomer-ai", "lablab-ai-ai-hackathons", "landing-ai", "landingsite", "landr", "langfuse", "langgraph", "langotalk", "langsmith", "languagetool", "lasting", "launching-next", "lavender-ai", "lawgeex", "layer-ai", "layla", "learn-prompting", "legalpad", "lemonade-ai", "lets-enhance", "letterboxd", "levels-fyi", "lever", "lex-machina", "lex-page", "library-of-congress-digital-collections", "life-pro-tips-reddit", "lifehacker", "lifesum", "lightical", "lil-miquela", "lindy-ai", "linkedin", "linkedin-learning-ai", "listen-notes", "listingcopy-ai", "liveplan", "liveportrait", "llama-cpp", "lm-studio", "logoai", "logos-bible", "lokalise-ai", "lookx", "loomly", "loopnet-ai", "loudly", "lovable", "ltx-studio", "lucid-ai", "ludo-ai", "luma", "luma-dream-machine", "luma-genie", "luma-ray", "lumen5", "luminar-neo", "lyricstudio", "macrostrat", "madkudu", "magiccoloringpages", "magician-for-figma", "magicschool-ai", "magnet-axiom", "magnific", "mailchimp-intuit-ai", "make-com", "make-magazine", "make-templates", "maket", "maltego", "malwarebazaar", "mandiant", "mangagpt", "manus-ai", "mapbox-ai", "market-chameleon", "marketing-plan-ai-hubspot", "marktechpost", "masterclass", "matcloud", "materialize", "materials-project", "mathpix", "matlab-simulink-ai", "matt-wolfe", "mattergen-microsoft", "matterport-ai", "mattvidpro-ai", "maven", "maxai-me", "mbari", "mealime", "meetup", "mem-ai", "memy-ai", "mendix-maia", "merlin-ai-extension", "merlin-bird-id-cornell", "meshy", "meshy-sculpt", "messari-ai", "meta-ai-llama-3-3", "meta-ray-ban", "meta-spark-ar", "metasploit", "metatrader-ai-signals", "meticulous", "metricool-ai", "microsoft-copilot", "midjourney-v6-1", "mindmeister-ai", "mini-course-generator", "mintlify", "miro-ai", "mistral-france", "mistral-le-chat", "mixamo-adobe", "mixmeister", "mlh-major-league-hacking", "moises", "mokker-ai", "molpal", "morning-chores", "motif", "motion", "motion-bank", "motiongpt", "move-ai", "moveit", "movies-ai-recommender", "msty", "mujoco", "multi-on", "munch", "murf", "musho", "musicfy", "musictheory-net", "myaskai", "myfitnesspal-ai", "myheritage-ai", "mylandscapes-ai", "n8n-workflows", "namelix", "namus-us", "nanit", "nanobrowser", "nanonets", "nansen", "napkin-ai", "nasa-ads", "naver-hyperclova-x-korea", "ncbi-genome", "ncbi-pubmed", "nengo", "neural-frames", "neurips", "new-arc", "nextdoor", "nightcafe", "nightshade", "nist-ai-rmf", "noaa", "nomad-list", "norm-ai", "nosto", "notebooklm-audio", "notion", "notion-ai", "notion-templates", "nova-ai", "novelai", "novelcrafter", "ntop", "nuance-dax-copilot", "nuclei-ai", "nurse-com", "nvidia-isaac", "nvidia-jetson", "nvidia-omniverse", "nvidia-omniverse-isaac", "o-reilly-live-events", "oanda", "obsidian-plugins", "ocean-biodiversity-info", "ocoya", "odla-ai", "oecd-data", "off-script", "offerup", "ollama", "ompl", "onetrust", "onfido", "onfleet", "onshape-ai", "open-context", "openai-bio-biogpt", "openai-cookbook", "openai-math-solver-o1", "openai-operator", "openai-tts", "openevidence", "openmoji-ai", "openrouter", "openspace", "openstreetmap", "openvsp", "optimizer-ai-sfx", "optimoroute", "optionsamurai", "optionstrat-ai", "orbital-insight", "originality-ai", "os-world-benchmark", "osint-combine", "osint-framework", "our-world-in-data", "outsystems", "overapi", "overjet", "overture-maps", "pachama", "packly-ai", "paired", "palantir-foundry", "palantir-gotham", "pandadoc-ai", "papers-with-code", "paradox-olivia", "patternedai", "payoneer-ai", "payscale", "pcmag-editors-choice", "pdf-ai", "pearl-ai", "pebblely", "pennylane", "peregrine", "perplexity-pro", "persado", "persefoni", "perseus-digital-library", "persona", "petpuls", "philpapers", "photomath", "photoshop-generative-fill", "physics-ai", "pi", "pi-inflection", "pictory", "picturethis-plant-id", "pika-2-0", "piktochart-ai", "pitch-ai", "pitchbook-ai", "pitchbook-news", "pixellab-ai", "pixels-com-ai-grader", "planet-labs", "planet-labs-ai", "planner-5d-ai", "plantin", "plask", "play-ht-audiobook", "playground", "playht", "plus-ai-google-slides", "podcastle", "podchaser", "poe-multi-model", "poll-the-people", "poly-cam", "postman-ai", "power-bi-copilot", "pramp", "preceden", "predis-ai", "prepared", "presentations-ai", "presto-vision", "prime-club", "product-hunt", "product-hunt-ship", "promethean-ai", "promptbase", "promptfoo", "prompthero", "prompting-guide-dair", "promptlayer", "promptperfect", "prompts-chat", "propertylens", "proposify-ai", "propstream", "prospera", "protonmail", "prowritingaid", "psycnet-apa", "ptc-creo-ai", "ptv-vissim", "pubchem", "publer-ai", "public-apis-github", "pubmed", "pulpit-ai", "pybullet", "qgis-plugins", "qiskit", "qr-code-ai-art", "qrcode-monster-sd", "questionwell", "quizgecko", "quizlet-magic-notes", "quran-com", "qwen-2-5-chat", "qwen-alibaba", "r", "r-aitools", "r-claudeai", "r-diy", "r-localllama", "r-openai", "r-singularity", "r-stablediffusion", "rabbit-r1", "radare2", "rakuten", "ramp-ai", "rapid-robotics", "rapidapi", "rapidsos", "rask-ai", "rath-by-kanaries", "rdkit", "ready-gov", "reality-defender", "realtime-robotics", "reaxys", "rebuy", "recall", "rechat", "reclaim-ai", "recon-ng", "recorded-future", "recraft-icons", "red-cross-emergency-app", "reddit-r-forhire", "reddit-r-slavelabour", "redfin-estimate", "reelgood", "refabric", "reflect", "regie-ai", "rehab-valuator", "reimaginehome", "relay-app", "relux-ai", "remini", "remote-ok", "remotive", "remove-bg", "replicate", "replika", "replit-agent", "repper-app", "researchrabbit", "resemble-ai", "resimpli", "resume-worded", "retool", "retool-ai", "retro-diffusion", "rev-ai", "reverso", "revinate", "reworkd", "rezi-ai", "riffusion", "riskonnect-ai", "rive", "riverside-ai", "roam-around", "robin-ai", "roboflow", "rocket-money", "rodin-hyper3d", "roo-code", "roofstock-ai", "ros", "rosebud-ai", "rosettafold", "rossum", "rotten-tomatoes", "routific", "rover-pet-care", "rows-ai", "runway-cinematic", "runway-com", "runway-gen-3", "runway-motion-brush", "rytr", "rytr-lyrics", "saashub", "sacred-texts", "sacred-texts-com", "salesforce-einstein", "salesforce-service-cloud-ai", "sana-ai", "sanas", "sanebox", "santiment", "sardine", "sas-survival-guide-app", "sba-loans", "scale-ai-defense", "scenario", "scenario-pixel", "schlumberger-delfi", "schrodinger", "scispace", "scispace-copilot", "scite-ai", "scopus", "scribe", "sea-machines", "seamlessm4t-meta", "second-spectrum", "secureframe", "seek-by-inaturalist", "seekout", "sefaria", "semantic-scholar", "semantic-scholar-tldr", "sensity-ai", "sentinelone-purple-ai", "sentry-ai", "serato-stems", "sermon-works", "sermonly", "seti-home-berkeley-ai", "seventh-sense", "sheetai", "shield-ai", "shodan", "shopify-magic", "shortform", "shortlyai", "shortwave", "shotdeck-ai", "sidechef", "sidewalk-labs-delve", "siemens-nx", "siemens-plant-simulation", "siemens-xcelerator", "sift", "signal", "signalpet", "sillytavern-frontend", "silviaterra", "simplified", "simplified-captions", "sisense-ai", "sita-ai", "skillshare", "skybox-blockade-labs", "skygrid", "skyvern", "skyview-nasa", "slickdeals", "slidesai", "sloyd", "smartwriter", "smithsonian-open-access", "smmry", "snack-prompt", "snap-lens-studio-ai", "snapedit", "snaptrude", "snort", "snyk-deepcode", "socarxiv", "socradar", "socratic-google", "softgen", "softr", "softr-ai", "solidworks-ai", "sora-openai", "soul-machines", "sounddraw-script", "sourcegraph-cody", "space-track-org", "spaceknow", "spacely-ai", "speak", "speechki", "spellbook", "spiderfoot", "spleeter-deezer", "splunk-ai", "spotify", "spotify-podcasts", "spycloud", "sql-chat", "squibler", "squibler-script", "ssrn", "stable-audio", "stable-video-diffusion", "stacksocial", "stanford-encyclopedia-of-philosophy", "statista", "stats-perform", "steam", "stellarium-web", "steve-ai", "sticker-baker", "stickermaker-ai", "storybird-ai", "storyboard-that", "storyboarder", "storytime-ai", "strava-ai", "styldod", "substance-3d-ai", "sudowrite", "suki-ai", "sumo", "sunnah-com", "suno", "suno-v4", "superblocks", "superhuman", "superhuman-ai", "supermaven", "supermeme-ai", "surfer-seo", "suttacentral", "swarm-openai", "swimm", "sylvera", "symbolab", "sync-so", "synthid-deepmind", "tableau-pulse", "tabnine", "tails-os", "talkpal", "talkspace", "tapas", "taplio-linkedin", "taranis", "taskade-ai", "taskrabbit", "tattoo-ai", "tattoosai", "teal", "techcrunch", "techcrunch-ai", "techcrunch-funding", "termly", "text-generation-webui", "text2sql-ai", "the-ai-advantage", "the-charley-project", "the-information", "the-met", "the-old-farmers-almanac", "the-rundown-ai", "the-verge", "the-verge-ai", "thehive-project", "theoi-com-greek", "theresanaiforthat-taaft", "these-lyrics-do-not-exist", "thoughtspot-sage", "thumbnail-ai", "thumbtack", "tickeron", "timeline-js", "tines", "tineye", "tl-dv", "tldr-ai", "toast-ai", "todoist", "todoist-ai", "together-ai", "token-metrics", "tomorrow-io", "toms-guide-best-ai", "toolsaday-script", "toonify-vidu", "topaz-gigapixel-ai", "topaz-photo-ai", "toptal", "tor-browser", "torq", "traceloop", "tractable", "trade-ideas", "trading-central", "trading-economics", "tradingview-ai", "trainual-ai", "trendspider", "trimble-ai", "tripo", "truewind", "trustradius", "tryfi", "tubebuddy", "tunebat", "turbotax-ai", "turnitin-ai", "tweethunter", "tweethunter-ai", "twitch-ai-games", "two-minute-papers", "uipath-ai", "uizard", "uizard-autodesigner", "uizard-wireframe", "uk-gov-data", "unbounce-smart-copy", "undermind", "uniphore", "unstructured", "unusual-whales", "upmetrics-ai", "upscayl-open-source", "uptake", "uptodate", "upwork", "urbanfootprint", "usa-gov", "usgs-data", "v-dem-institute", "v0", "v0-by-vercel", "vance-ai", "vanna-ai", "vanta-ai", "vedabase", "vena-ai", "venngage-ai", "veo-2-google", "veracrypt", "veras-evolvelab", "veritone", "veryfi", "veterinarypartner", "vetology-ai", "vic-ai", "videahealth", "vidiq", "virtualstagingai", "virustotal", "visaai", "visily", "visme-ai", "vizard", "vizcom", "vllm", "vocal-remover-ultimate-vr", "voicemod", "vue-ai", "vyond", "wals-world-atlas-of-language-structures", "wandelbots", "watabou-generators", "watershed", "wav2lip", "wavtool", "wayback-machine", "waymark", "we-work-remotely", "web-of-science", "webtoons", "wellfound-angellist", "whimsical-ai", "whimsical-flowchart-ai", "whisper-openai", "whistle", "who-data", "whoop", "wikihow", "wikipedia-history-portal", "windsurf", "windward", "windy", "winnie", "winston-ai", "wireshark", "wisdolia", "wise", "wise-rates", "wix-adi", "woebot", "wolfram-alpha", "wolfram-alpha-physics", "wombo-dream", "wonderplan", "wordtune-read", "workable", "working-nomads", "world-bank-data", "world-history-encyclopedia", "worldlabs-fei-fei-li", "writelisting-com", "wysa", "xe-com", "xmind-ai", "y-combinator-startup-school", "yc-co-founder-matching", "ycharts", "yelp-ai", "yesplz-style-ai", "yeswehack", "yippity", "ynab", "yoodli-ai", "you-com", "youversion", "zapier-ai-agents", "zapier-best-ai", "zapier-cli-plugins", "zapier-templates", "zebra-brand", "zebra-medical", "zeek", "zellerfeld", "zelros", "zendesk-ai", "zillow-zestimate", "zimmwriter", "zoho-expense", "zoo-dev", "zotero-gpt"]);
const TITLE_PROMISE = ": Features, Pricing &amp; Alternatives | AI Framework";
let homeBody = null;
let appBody = null;
let indexCache = null;
let goCache = null;
let placementsCache = null;

// Canonical/title/meta fix (Dec 22, 2026): tools without a static shell were
// served app.html verbatim, whose canonical/og:url point at the homepage and
// whose title is generic — every such tool page told crawlers "I'm really
// the homepage". Rewrite head metadata per slug before serving, using the
// live directory index for the real name/description. Unknown slugs get a
// real 404 + noindex instead of a soft-404 homepage copy.
function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function setCanonical(html, url) {
  if (/<link[^>]*rel="canonical"[^>]*>/.test(html)) {
    return html.replace(/<link[^>]*rel="canonical"[^>]*>/,
      `<link rel="canonical" href="${url}"/>`);
  }
  return html.replace("</head>", `<link rel="canonical" href="${url}"/></head>`);
}
function setMeta(html, attr, key, content) {
  const re = new RegExp(`<meta[^>]*${attr}="${key}"[^>]*>`);
  const tag = `<meta ${attr}="${key}" content="${esc(content)}"/>`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace("</head>", `${tag}</head>`);
}
function applyToolMeta(html, slug, entry) {
  const url = `https://ai-framework.io/tool/${slug}`;
  let out = setCanonical(html, url);
  out = setMeta(out, "property", "og:url", url);
  out = setMeta(out, "property", "og:site_name", "AI Framework");
  out = setMeta(out, "property", "og:image", "https://ai-framework.io/social-card.png");
  out = setMeta(out, "property", "og:image:width", "1200");
  out = setMeta(out, "property", "og:image:height", "630");
  out = setMeta(out, "property", "og:image:alt", "AI Framework \u2014 AI Pages, every tool has a page");
  out = setMeta(out, "name", "twitter:card", "summary_large_image");
  out = setMeta(out, "name", "twitter:image", "https://ai-framework.io/social-card.png");
  if (entry) {
    const title = `${entry.name} | AI Framework`;
    const desc = String(entry.description || "").slice(0, 300);
    out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
    if (desc) {
      out = setMeta(out, "name", "description", desc);
      out = setMeta(out, "property", "og:description", desc);
      out = setMeta(out, "name", "twitter:description", desc);
    }
    out = setMeta(out, "property", "og:title", title);
    out = setMeta(out, "name", "twitter:title", title);
    out = setMeta(out, "property", "og:type", "article");
  }
  return out;
}
async function lookupEntry(env, request, slug) {
  try {
    if (!indexCache) {
      const res = await env.ASSETS.fetch(new URL("/data/directory-index.json", request.url));
      const data = await res.json();
      indexCache = new Map((data.entries || []).map((e) => [String(e.slug).toLowerCase(), e]));
    }
    return indexCache.get(slug) || null;
  } catch (e) {
    return undefined; // lookup failed: serve shell, do not 404 real tools
  }
}


// Server-rendered tool body (SEO preview, Dec 27, 2026): function-served
// tool pages previously shipped an empty #root plus a generic noscript
// fallback, so crawlers that do not run JS saw no tool name, description,
// category or pricing in the body. Inject the real directory record into
// #root as static HTML; the React app replaces it on load, so signed-in
// interactivity (claim box, favorites) is unchanged. Static-shell tools
// already carry body content and pass through untouched above.
async function lookupOfficial(env, request, slug) {
  try {
    if (!goCache) {
      const res = await env.ASSETS.fetch(new URL("/data/go-map.json", request.url));
      goCache = await res.json();
    }
    return goCache[slug] || null;
  } catch (e) {
    return null;
  }
}
function catSlug(c) {
  return String(c || "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
// Categories without a /category/<slug>/ page link to their real home instead
// of a dead category URL (Adult lives at /adult/, the rest at the directory).
function catHref(c) {
  const map = {
    "Adult / 18+": "/adult/",
    "Education (Expanded)": "/category/education/",
    "Other": "/directory/",
    "Underground / TikTok-Viral AI": "/directory/",
  };
  return map[c] || `/category/${catSlug(c)}/`;
}
function pricingLabel(pricing) {
  const map = { free: "Free", freemium: "Freemium", paid: "Paid" };
  return map[String(pricing || "").toLowerCase()] || "Pricing not listed";
}
// Badge truth (Fix #2a): placements.json decides badges/claim state in
// SSR too, same predicate as scripts/placements-lib.mjs. Missing expiry
// = no badge; Verified requires claimed + all five checks dated.
async function lookupPlacements(env, request) {
  try {
    if (!placementsCache) {
      const res = await env.ASSETS.fetch(new URL("/data/placements.json", request.url));
      const data = await res.json();
      placementsCache = data.placements || [];
    }
    return placementsCache;
  } catch (e) { return []; }
}
const VERIFIED_CHECKS = ["owner_confirmed","price_current","link_works","description_accurate","support_contact"];
function badgeState(placements, slug) {
  const today = new Date().toISOString().slice(0, 10);
  const mine = (placements || []).filter((x) => x && x.slug === slug);
  const active = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x.starts_at || "") &&
    /^\d{4}-\d{2}-\d{2}$/.test(x.expires_at || "") &&
    x.starts_at <= today && today <= x.expires_at;
  return {
    featured: mine.some((x) => x.kind === "featured" && active(x)),
    sponsored: mine.some((x) => x.kind === "sponsored" && active(x)),
    verified: mine.some((x) => x.kind === "verified" && active(x) && x.claimed === true &&
      x.checks && VERIFIED_CHECKS.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(x.checks[c] || ""))),
    claimed: mine.some((x) => x.claimed === true),
  };
}
function renderToolBody(slug, entry, official, badges) {
  const cats = (entry.categories && entry.categories.length ? entry.categories : [entry.category]).filter(Boolean);
  const tags = (entry.tags || []).filter(Boolean);
  const pricing = pricingLabel(entry.pricing);
  let host = "";
  try { host = official ? new URL(official).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  const ld = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: entry.name,
    description: String(entry.description || "").slice(0, 300),
    url: `https://ai-framework.io/tool/${slug}`,
    applicationCategory: entry.category || undefined,
  };
  if (String(entry.pricing).toLowerCase() === "free") {
    ld.offers = { "@type": "Offer", price: "0", priceCurrency: "USD" };
  }
  const catLinks = cats.map((c) =>
    `<a href="${catHref(c)}">${esc(c)}</a>`).join(" · ");
  const tagList = tags.length
    ? `<p class="af-ssr-tags">${tags.map((x) => `<span>${esc(x)}</span>`).join("")}</p>` : "";
  return `<main class="af-ssr-tool">
<style>
.af-ssr-tool{max-width:860px;margin:0 auto;padding:40px 20px 56px;color:#F4F1EA;font-family:Satoshi,-apple-system,"Segoe UI",sans-serif}
.af-ssr-tool .af-ssr-crumb{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#C9A25E;margin:0 0 14px}
.af-ssr-tool .af-ssr-crumb a{color:#C9A25E}
.af-ssr-tool h1{font-family:"Clash Display",Satoshi,sans-serif;font-size:clamp(34px,7vw,56px);line-height:1.05;margin:0 0 10px}
.af-ssr-tool .af-ssr-meta{color:#A8A294;font-size:15px;margin:0 0 18px}
.af-ssr-tool .af-ssr-desc{font-size:18px;line-height:1.6;margin:0 0 22px;max-width:42em}
.af-ssr-tool .af-ssr-visit{display:inline-block;background:#8B5CF6;color:#fff;font-weight:700;padding:13px 22px;border-radius:8px;text-decoration:none;margin:0 12px 14px 0}
.af-ssr-tool .af-ssr-official{color:#A8A294;font-size:14px}
.af-ssr-tool .af-ssr-affiliate{color:#C9A25E;font-size:14px;margin:-6px 0 18px}
.af-ssr-tool .af-ssr-tags span{display:inline-block;border:1px solid rgba(201,162,94,.45);border-radius:999px;padding:4px 11px;margin:0 7px 8px 0;font-size:13px;color:#F4F1EA}
.af-ssr-tool .af-ssr-claim{border:1px solid rgba(139,92,246,.55);border-radius:10px;padding:16px 18px;margin-top:26px;font-size:15px;line-height:1.55}
.af-ssr-tool .af-ssr-claim a{color:#C9A25E;font-weight:700}
.af-ssr-tool .af-ssr-more{margin-top:22px;font-size:15px}.af-ssr-tool .af-ssr-more a{color:#C9A25E}
</style>
<p class="af-ssr-crumb"><a href="/directory/">Directory</a> / ${catLinks}</p>
<h1>${esc(entry.name)}</h1>
${badges && (badges.featured || badges.sponsored || badges.verified) ? `<p class="af-ssr-meta">${[badges.sponsored ? "Sponsored" : "", badges.featured ? "\u2605 Featured" : "", badges.verified ? "Verified" : ""].filter(Boolean).join(" \u00b7 ")}</p>` : ""}
<p class="af-ssr-meta">${esc(cats.join(" · "))} · ${esc(pricing)}</p>
<p class="af-ssr-desc">${esc(entry.description || "")}</p>
<p><a class="af-ssr-visit" href="/go/${esc(slug)}" rel="noopener${entry.affiliate ? " sponsored" : ""}">Visit ${esc(entry.name)}</a>${host ? `<span class="af-ssr-official">Official site: ${esc(host)}</span>` : ""}</p>
${entry.affiliate ? `<p class="af-ssr-affiliate">Affiliate link: AI Framework may earn a commission if you buy through the Visit link, at no extra cost to you.</p>` : ""}
${tagList}
<div class="af-ssr-claim">${badges && badges.claimed ? "Claimed by owner. " : "Not claimed yet. "}Own ${esc(entry.name)}? <a href="/advertise/?type=claim&amp;tool=${encodeURIComponent(entry.name)}&amp;page=${encodeURIComponent(`https://ai-framework.io/tool/${slug}/`)}&amp;source=tool-page#claim">Claim this page free</a> — kind of like Google Business, for AI tools. Verified is $99 for 90 days; paying never buys the badge, the checks must pass.</div>
<p class="af-ssr-more">Browse more ${catLinks} tools, or <a href="/find/?q=${encodeURIComponent(entry.name)}">find alternatives in the finder</a>.</p>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</main>`;
}

export async function onRequest({ request, env }) {
  const asset = await env.ASSETS.fetch(request);
  if (asset.status >= 300 && asset.status < 400) return asset;

  const body = await asset.text();
  const slug = decodeURIComponent(
    new URL(request.url).pathname.replace(/\/+$/, "").split("/").pop() || "",
  ).toLowerCase();
  if (!homeBody) {
    homeBody = await (await env.ASSETS.fetch(new URL("/index.html", request.url))).text();
  }
  if (body !== homeBody) {
    // Static shell exists: point canonical/og:url at this tool, keep its
    // own title/description (thin-listing title softening unchanged).
    let out = slug ? applyToolMeta(body, slug, null) : body;
    if (slug && THIN_SLUGS.has(slug) && out.includes(TITLE_PROMISE)) {
      out = out.split(TITLE_PROMISE).join(" | AI Framework");
      out = out.replace(
        "</head>",
        `<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","url":"https://ai-framework.io/tool/${slug}","dateModified":"2026-11-01"}</script></head>`,
      );
    }
    return new Response(out, { status: asset.status, headers: asset.headers });
  }
  if (!appBody) {
    appBody = await (await env.ASSETS.fetch(new URL("/app.html", request.url))).text();
  }
  const entry = slug ? await lookupEntry(env, request, slug) : undefined;
  let out = applyToolMeta(appBody, slug, entry || null);
  if (entry) {
    const official = await lookupOfficial(env, request, slug);
    const badges = badgeState(await lookupPlacements(env, request), slug);
    out = out.replace('<div id="root" tabindex="-1"></div>',
      `<div id="root" tabindex="-1">${renderToolBody(slug, entry, official, badges)}</div>`);
  }
  let status = 200;
  if (entry === null) {
    status = 404;
    out = setMeta(out, "name", "robots", "noindex, follow");
  }
  return new Response(out, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
