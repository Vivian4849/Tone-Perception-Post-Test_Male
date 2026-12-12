/* ============================================================================
   Mandarin Tone Perception Test - POST-TEST CONFIGURATION  (男生版)
   ----------------------------------------------------------------------------
   基于 v2.7 最终版 config.js 生成。
   音频：audio/Perception_post_audio_M (1-48).mp3
         (1-8)  = 练习/post-practice（两版顺序一致，不 shuffle）
         (9-48) = 正式/post（两版各自固定乱序，不雷同）
   答案跟随原音频编号，shuffle 只重排题目呈现顺序。
   两个链接除练习 8 题顺序一致外，正式 40 题顺序不同。
   shuffleItems = false（顺序在本文件里已写死，不再运行时随机）
   ========================================================================== */
window.TONE_TEST_ENDPOINT = "https://script.google.com/macros/s/AKfycbw79VIcIpIDw8RJdzTRlj57qCgG5LFBSs74IN92QwabRNVZtaoToqnG1xJGWboCFAZU/exec";

const SETTINGS = {
  maxPlays: 2,
  shuffleItems: false,
  requireAnswerBeforeNext: true
};

const AUDIO_CONFIG = {
  "post-practice": [
    { audio: "audio/Perception_post_audio_M%20(1).mp3", answer: [4, 1] },   // 练1 nù dāi T4T1
    { audio: "audio/Perception_post_audio_M%20(2).mp3", answer: [3, 1] },   // 练2 kěn dēn T3T1
    { audio: "audio/Perception_post_audio_M%20(3).mp3", answer: [3, 4] },   // 练3 zǎ sào T3T4
    { audio: "audio/Perception_post_audio_M%20(4).mp3", answer: [2, 3] },   // 练4 lái gǎo T2T3
    { audio: "audio/Perception_post_audio_M%20(5).mp3", answer: [1, 2] },   // 练5 gōu nóu T1T2
    { audio: "audio/Perception_post_audio_M%20(6).mp3", answer: [2, 4] },   // 练6 pái cào T2T4
    { audio: "audio/Perception_post_audio_M%20(7).mp3", answer: [4, 2] },   // 练7 nòu bín T4T2
    { audio: "audio/Perception_post_audio_M%20(8).mp3", answer: [1, 3] }   // 练8 māi mǐ T1T3
  ],

  "post": [
    { audio: "audio/Perception_post_audio_M%20(23).mp3", answer: [4, 4] },   // 1 tù pù T4T4
    { audio: "audio/Perception_post_audio_M%20(13).mp3", answer: [4, 2] },   // 2 pì bén T4T2
    { audio: "audio/Perception_post_audio_M%20(30).mp3", answer: [2, 1] },   // 3 pín pāo T2T1
    { audio: "audio/Perception_post_audio_M%20(37).mp3", answer: [4, 1] },   // 4 làn cū T4T1
    { audio: "audio/Perception_post_audio_M%20(21).mp3", answer: [2, 2] },   // 5 bái lá T2T2
    { audio: "audio/Perception_post_audio_M%20(22).mp3", answer: [1, 4] },   // 6 bēn nào T1T4
    { audio: "audio/Perception_post_audio_M%20(45).mp3", answer: [4, 4] },   // 7 nào pèi T4T4
    { audio: "audio/Perception_post_audio_M%20(28).mp3", answer: [4, 1] },   // 8 sù mī T4T1
    { audio: "audio/Perception_post_audio_M%20(14).mp3", answer: [3, 4] },   // 9 lǔ dà T3T4
    { audio: "audio/Perception_post_audio_M%20(26).mp3", answer: [3, 3] },   // 10 cǎo cǒu T3T3
    { audio: "audio/Perception_post_audio_M%20(29).mp3", answer: [3, 1] },   // 11 cǎn pēn T3T1
    { audio: "audio/Perception_post_audio_M%20(18).mp3", answer: [2, 2] },   // 12 pán nóu T2T2
    { audio: "audio/Perception_post_audio_M%20(35).mp3", answer: [2, 3] },   // 13 páo lǒu T2T3
    { audio: "audio/Perception_post_audio_M%20(32).mp3", answer: [1, 1] },   // 14 dān lāi T1T1
    { audio: "audio/Perception_post_audio_M%20(24).mp3", answer: [2, 4] },   // 15 sén dàn T2T4
    { audio: "audio/Perception_post_audio_M%20(11).mp3", answer: [2, 4] },   // 16 kóu bàn T2T4
    { audio: "audio/Perception_post_audio_M%20(17).mp3", answer: [3, 3] },   // 17 nǎo kǔ T3T3
    { audio: "audio/Perception_post_audio_M%20(40).mp3", answer: [3, 2] },   // 18 mǎ léi T3T2
    { audio: "audio/Perception_post_audio_M%20(25).mp3", answer: [3, 1] },   // 19 děn kōu T3T1
    { audio: "audio/Perception_post_audio_M%20(20).mp3", answer: [2, 2] },   // 20 kán kú T2T2
    { audio: "audio/Perception_post_audio_M%20(43).mp3", answer: [3, 3] },   // 21 něi dǎi T3T3
    { audio: "audio/Perception_post_audio_M%20(36).mp3", answer: [2, 3] },   // 22 mí fǔ T2T3
    { audio: "audio/Perception_post_audio_M%20(33).mp3", answer: [1, 2] },   // 23 cān nín T1T2
    { audio: "audio/Perception_post_audio_M%20(9).mp3", answer: [4, 3] },   // 24 pài lěi T4T3
    { audio: "audio/Perception_post_audio_M%20(41).mp3", answer: [3, 2] },   // 25 nǎo fén T3T2
    { audio: "audio/Perception_post_audio_M%20(12).mp3", answer: [4, 2] },   // 26 kù tá T4T2
    { audio: "audio/Perception_post_audio_M%20(46).mp3", answer: [1, 1] },   // 27 zān nā T1T1
    { audio: "audio/Perception_post_audio_M%20(34).mp3", answer: [4, 3] },   // 28 dèi cěn T4T3
    { audio: "audio/Perception_post_audio_M%20(19).mp3", answer: [2, 1] },   // 29 gén dōu T2T1
    { audio: "audio/Perception_post_audio_M%20(15).mp3", answer: [1, 2] },   // 30 sāo gán T1T2
    { audio: "audio/Perception_post_audio_M%20(44).mp3", answer: [1, 4] },   // 31 nāo zàn T1T4
    { audio: "audio/Perception_post_audio_M%20(47).mp3", answer: [1, 1] },   // 32 dēn cāi T1T1
    { audio: "audio/Perception_post_audio_M%20(10).mp3", answer: [1, 2] },   // 33 bēn nén T1T2
    { audio: "audio/Perception_post_audio_M%20(16).mp3", answer: [3, 4] },   // 34 pǎn gèi T3T4
    { audio: "audio/Perception_post_audio_M%20(38).mp3", answer: [2, 1] },   // 35 péi zēn T2T1
    { audio: "audio/Perception_post_audio_M%20(39).mp3", answer: [4, 4] },   // 36 cà nèi T4T4
    { audio: "audio/Perception_post_audio_M%20(42).mp3", answer: [1, 3] },   // 37 nāo tǎn T1T3
    { audio: "audio/Perception_post_audio_M%20(48).mp3", answer: [3, 4] },   // 38 tǒu nìn T3T4
    { audio: "audio/Perception_post_audio_M%20(31).mp3", answer: [4, 3] },   // 39 lì kǎn T4T3
    { audio: "audio/Perception_post_audio_M%20(27).mp3", answer: [1, 3] }   // 40 kā tǎn T1T3
  ]
};
