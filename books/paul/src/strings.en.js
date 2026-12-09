/* English interface strings for Paul's Journeys. */
const EN={
 brand:"Paul’s Journeys",eyebrow:"Bible study · Acts and Paul’s letters",
 terrain:"Terrain",clean:"Clean",dark:"Dark",light:"Light",langBtn:"عربي",
 play:"Play the journey",pause:"Pause",resume:"Resume",prev:"Previous stop",next:"Next stop",restart:"Start again",
 stop:(i,n)=>`Stop ${i} of ${n}`,start:"Start",soon:"Coming soon",with:"Who travels",
 byLand:"By land",bySea:"By sea",via:"passing through",ctx:"for context",
 story:"The story, stop by stop",storySub:"Every point restates what the text says. Tap a place to see it on the map.",
 showMap:"Show on the map ↑",
 wb:"Warren Wiersbe’s teaching",wbHis:"His view",wbLife:"For your life",wbNote:(src)=>`Summarised in our own words from ${src}, with one short quote. His headings are his own.`,
 dateNote:"Dates are approximate and come from outside the Scripture text.",
 avdHead:"Van Dyke (AVD)",avdFoot:"Click AVD to read this passage on Bible.com.",readOn:"Read on Bible.com ↗",
 nltHead:"New Living Translation (NLT)",nltBody:"The NLT text is copyrighted, so it isn’t shown inside this page.",nltFoot:"Click NLT to read this passage on Bible.com.",
 foot:"Scripture links: New Living Translation (NLT) and Smith & Van Dyke (AVD) on Bible.com. The Van Dyke text shown in tooltips is in the public domain. Places: Bible name, with today’s town and country underneath; some ancient sites are near, not under, a modern town. Map: Natural Earth (public domain) and AWS Terrain Tiles (SRTM and other open sources). Routes between towns are drawn as simple arcs, not the exact roads.",
 home:"← All studies",
 details:"Details below ↓",collapse:"Collapse this stop",expand:"Open this stop",collapseAll:"Collapse all",expandAll:"Open all",
 zoomIn:"Zoom in",zoomOut:"Zoom out",fit:"Back to this stop",
 tripTxt:(t,by)=>`about <span dir="ltr">${t.km}</span> km · about <span dir="ltr">${t.days}</span> ${t.one?"day":"days"} ${by==="sea"?"by ship":"on foot"}`,
 est:"estimate",estNote:"Estimate from outside the Scripture text: the straight distance plus a little for the road or the sea route, at about 20 to 30 km a day on foot, or 80 to 150 km a day by ship, depending on the wind. Acts does not say how long each stage took.",
 books:{ACT:"Acts",ROM:"Romans","1TI":"1 Timothy","2TI":"2 Timothy",TIT:"Titus"}
};
