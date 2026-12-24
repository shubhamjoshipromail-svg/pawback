/* Made-up donors and animals. No real person, animal, clinic or payment. */
(function (root) {
  const names = "Aina Rahman,Tan Mei Ling,Kavitha Nair,Farid Osman,Lim Wei Jie,Siti Hajar,Daniel Wong,Priya Menon,Nurul Izzah,Chong Kah Yee,Arjun Pillai,Hafiz Zain,Grace Lee,Rosnah Ali,Vincent Goh,Meera Suresh,Azlan Shah,Ng Siew Lan,Balqis Omar,Jason Teoh,Deepa Raj,Amirul Hakim,Ong Pei Shan,Zarina Yusof,Kumar Velu,Michelle Yap,Iskandar Noor,Low Jia Hui,Sharmila Das,Haziq Ismail,Ivy Chan,Rashid Karim,Tey Boon Kiat,Latifah Musa,Naveen Rao,Elaine Koh,Syafiq Roslan,Yeoh Li Ann,Fatimah Idris,Ganesh Muthu".split(",");
  root.sampleGifts = function (today) {
    let s = 20261223; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    const iso = (t) => new Date(t).toISOString().slice(0, 10), out = ["name,date,amount,opt out"];
    names.forEach((n, i) => {
      const k = 1 + Math.floor(r() * r() * 11), size = [10, 20, 30, 50, 50, 100, 200][Math.floor(r() * 7)];
      let t = today - (12 + r() * r() * 800) * 86400000;
      for (let j = 0; j < k; j++) { out.push([n, iso(t), r() < .75 ? size : size * 2, i === 17 && !j ? "yes" : ""].join(",")); t -= (30 + r() * 170) * 86400000; }
    });
    return out.join("\n");
  };
  /* Made-up gifts for the 30 days after a list. Picked and random people get the same odds, so this proves nothing about the ranking. */
  root.sampleReturns = function (names, start) {
    let s = 77; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, iso = (d) => new Date(start + d * 86400000).toISOString().slice(0, 10);
    return names.filter(() => r() < .3).map((n) => [n, iso(1 + Math.floor(r() * 28)), [10, 20, 30, 50][Math.floor(r() * 4)], ""].join(",")).concat(["New Donor," + iso(31) + ",20,"]).join("\n");
  };
  root.sampleTotals = function () {
    let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const arm = (n, p, sizes) => { const a = { n, gave: 0, sum: 0, sq: 0 }; for (let i = 0; i < n; i++) if (r() < p) { const y = sizes[Math.floor(r() * sizes.length)]; a.gave++; a.sum += y; a.sq += y * y; } return a; };
    return Array.from({ length: 300 }, (_, i) => ({ id: "made-up-" + i, picked: arm(8, .06, [20, 50, 50, 100, 200]), random: arm(2, .05, [10, 20, 30, 50, 100]) }));
  };
  root.ANIMALS = [
    { id: "bulan", name: "Bulan", need: 480, raised: 165, en: "a two-year-old cat recovering from a broken leg. She needs a second X-ray and four weeks of pain relief", ms: "seekor kucing berusia dua tahun yang sedang pulih daripada patah kaki. Dia memerlukan X-ray kedua dan ubat tahan sakit selama empat minggu" },
    { id: "kopi", name: "Kopi", need: 350, raised: 90, en: "a six-year-old dog who has been waiting for a home. He needs his yearly vaccination and dental treatment", ms: "seekor anjing berusia enam tahun yang masih menunggu rumah baharu. Dia memerlukan vaksin tahunan dan rawatan gigi" },
    { id: "trio", name: "Satu, Dua and Tiga", need: 270, raised: 210, en: "three kittens found together. They need deworming, vaccinations and a month of food", ms: "tiga ekor anak kucing yang ditemui bersama. Mereka memerlukan ubat cacing, vaksin dan makanan untuk sebulan" },
  ];
})(typeof globalThis !== "undefined" ? globalThis : window);
