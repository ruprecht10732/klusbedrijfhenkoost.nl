
const { processStepsKleineKlussen, businessData } = require('./page-data/shared');
const legalData = require('./page-data/legal');
const mainData = require('./page-data/main');
const servicesData = require('./page-data/services');
const schuifdeurLatenPlaatsen = require('./page-data/klus/schuifdeur-laten-plaatsen');
const timmermanPerUur = require('./page-data/klus/timmerman-per-uur');
const binnendeurPlaatsen = require('./page-data/klus/binnendeur-plaatsen');
const klusjesmanPerUurBoeken = require('./page-data/klus/klusjesman-per-uur-boeken');
const buitenZonneschermLatenPlaatsen = require('./page-data/klus/buiten-zonnescherm-laten-plaatsen');
const lampLatenOphangen = require('./page-data/klus/lamp-laten-ophangen');
const kattenluikLatenPlaatsen = require('./page-data/klus/kattenluik-laten-plaatsen');
const gordijnrailLatenMonteren = require('./page-data/klus/gordijnrail-laten-monteren');
const reparatieEnOnderhoudService = require('./page-data/klus/reparatie-en-onderhoud-service');
const rolgordijnLatenOphangen = require('./page-data/klus/rolgordijn-laten-ophangen');
const vouwgordijnLatenOphangen = require('./page-data/klus/vouwgordijn-laten-ophangen');
const gordijnLatenOphangen = require('./page-data/klus/gordijn-laten-ophangen');
const stellingkastLatenMonteren = require('./page-data/klus/stellingkast-laten-monteren');
const tochtstripsLatenPlaatsen = require('./page-data/klus/tochtstrips-laten-plaatsen');
const wandpaneelLatenPlaatsen = require('./page-data/klus/wandpaneel-laten-plaatsen');
const inmeetservice = require('./page-data/klus/inmeetservice');
const gatenLatenBoren = require('./page-data/klus/gaten-laten-boren');
const traphekjeLatenPlaatsen = require('./page-data/klus/traphekje-laten-plaatsen');
const schuttingLatenPlaatsen = require('./page-data/klus/schutting-laten-plaatsen');
const klemmendRaamLatenMaken = require('./page-data/klus/klemmend-raam-laten-maken');
const koofLatenMaken = require('./page-data/klus/koof-laten-maken');
const dakraamLatenPlaatsen = require('./page-data/klus/dakraam-laten-plaatsen');
const deurLatenInkorten = require('./page-data/klus/deur-laten-inkorten');
const houtrotLatenRepareren = require('./page-data/klus/houtrot-laten-repareren');
const deurkozijnLatenPlaatsen = require('./page-data/klus/deurkozijn-laten-plaatsen');
const opdekdeurLatenAfhangen = require('./page-data/klus/opdekdeur-laten-afhangen');
const stompeDeurLatenAfhangen = require('./page-data/klus/stompe-deur-laten-afhangen');
const tvLatenOphangen = require('./page-data/klus/tv-laten-ophangen');
const ophangservice = require('./page-data/klus/ophangservice');
const buitendeurPlaatsen = require('./page-data/klus/buitendeur-plaatsen');

const pageData = {
  ...mainData,
  ...servicesData,
  ...legalData,
  processStepsKleineKlussen,
  businessData,
  "klus_pages": {
    "schuifdeur-laten-plaatsen": schuifdeurLatenPlaatsen,
    "timmerman-per-uur": timmermanPerUur,
    "binnendeur-plaatsen": binnendeurPlaatsen,
    "klusjesman-per-uur-boeken": klusjesmanPerUurBoeken,
    "lamp-laten-ophangen": lampLatenOphangen,
    "kattenluik-laten-plaatsen": kattenluikLatenPlaatsen,
    "gordijnrail-laten-monteren": gordijnrailLatenMonteren,
    "reparatie-en-onderhoud-service": reparatieEnOnderhoudService,
    "rolgordijn-laten-ophangen": rolgordijnLatenOphangen,
    "vouwgordijn-laten-ophangen": vouwgordijnLatenOphangen,
    "gordijn-laten-ophangen": gordijnLatenOphangen,
    "stellingkast-laten-monteren": stellingkastLatenMonteren,
    "tochtstrips-laten-plaatsen": tochtstripsLatenPlaatsen,
    "wandpaneel-laten-plaatsen": wandpaneelLatenPlaatsen,
    "inmeetservice": inmeetservice,
    "gaten-laten-boren": gatenLatenBoren,
    "traphekje-laten-plaatsen": traphekjeLatenPlaatsen,
    "deur-laten-inkorten": deurLatenInkorten,
    "schutting-laten-plaatsen": schuttingLatenPlaatsen,
    "houtrot-laten-repareren": houtrotLatenRepareren,
    "deurkozijn-laten-plaatsen": deurkozijnLatenPlaatsen,
    "buiten-zonnescherm-laten-plaatsen": buitenZonneschermLatenPlaatsen,
    "klemmend-raam-laten-maken": klemmendRaamLatenMaken,
    "opdekdeur-laten-afhangen": opdekdeurLatenAfhangen,
    "koof-laten-maken": koofLatenMaken,
    "dakraam-laten-plaatsen": dakraamLatenPlaatsen,
    "stompe-deur-laten-afhangen": stompeDeurLatenAfhangen,
    "tv-laten-ophangen": tvLatenOphangen,
    "ophangservice": ophangservice,
    "buitendeur-plaatsen": buitendeurPlaatsen
  }

};

module.exports = Object.freeze(pageData);