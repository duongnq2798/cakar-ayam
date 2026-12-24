# Whose work this uses

Our code and our model weights (`engine/gate.onnx`, `public/model/gate.bin`, `public/model/layer.json`) are under the Apache License 2.0, see LICENSE. Our own texts are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). What we did not make ourselves:

## In the site

| What | From | Licence | Changed |
|---|---|---|---|
| Example doodles (`public/data/doodles.json`) | [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset), Google | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | scaled, points thinned, some with a word added |
| 160 drawings that check the site against the notebook (`test/reference.json`) | Quick, Draw!, Google | CC BY 4.0 | simplified by Google, scored by our model |
| Handwriting (`public/data/hand.json`, and the words added to doodles) | [UJI Pen Characters, version 2](https://archive.ics.uci.edu/dataset/177/uji+pen+characters+version+2), Prat, Castro, Llorens, Marzal and Vilar, 2008 | CC BY 4.0 | scaled, points thinned, letters set into words |
| Typeface "Cikgu Text" | [Andika 6.101](https://software.sil.org/andika/), Copyright 2004-2022 SIL International | SIL Open Font License 1.1 (`public/fonts/OFL-Andika.txt`) | cut down to the letters we use, and renamed as the licence asks |
| `public/js/qrcode.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), Kazuhiko Arase, 2009 | MIT (`public/js/qrcode.LICENSE.txt`) | an export line was added |
| Photos | see below | CC0 1.0 | cropped to the face, made smaller |

| Photo | Original title | By |
|---|---|---|
| kopi.jpg | [Gorgeous boy](https://www.flickr.com/photos/36943025@N07/15081948714) | Lo (L's pets & stuff) |
| biskut.jpg | [Office dog portraits](https://www.flickr.com/photos/36943025@N07/26407452085) | Lo (L's pets & stuff) |
| susu.jpg | [Office dog portraits](https://www.flickr.com/photos/36943025@N07/26381504586) | Lo (L's pets & stuff) |
| tompok.jpg | [Mother cat sitting 2](https://www.flickr.com/photos/29507259@N02/3565613797) | Chiara Coetzee |
| kelabu.jpg | [Gray kitten looking at camera](https://www.flickr.com/photos/29507259@N02/3565592601) | Chiara Coetzee |
| comot.jpg | [kitten looking camera](https://www.rawpixel.com/image/3338639/free-photo-image-animal-kitten-abyssinian) | rawpixel, author not named |
| salji.jpg | [Kitten looking away](https://www.rawpixel.com/image/3338484/free-photo-image-cat-angora-animal) | rawpixel, author not named |
| kicap.jpg | [Black dog portrait](https://www.rawpixel.com/image/3283283/free-photo-image-dog-retriever-labrador-animal) | rawpixel, author not named |
| mango.jpg | [Brown dog portrait](https://www.rawpixel.com/image/6018614/brown-dog-portrait-free-public-domain-cc0-photo) | rawpixel, author not named |
| try/cho1.jpg | [Dog Sitting](https://stocksnap.io/photo/dog-sitting-G0FELKAALC) | Kristin Hardwick |

The names, stories and bills beside these photos are invented for the demo. The mock-up `public/try/look.png` uses kopi.jpg, tompok.jpg and five drawings from Quick, Draw! (Google, CC BY 4.0, resized).

## In the training and the test of the model

Apart from the files named above, not in this repository; the notebook downloads them.

| What | Licence | Used for |
|---|---|---|
| Quick, Draw!, Google | CC BY 4.0 | training and test |
| [Quick, Draw! Appendix](https://github.com/studiomoniker/Quickdraw-appendix), Moniker | CC BY 4.0 | training and test (rude doodles, never shown) |
| UJI Pen Characters, version 2 | CC BY 4.0 | training and test |
| [Omniglot](https://github.com/brendenlake/omniglot), Brenden Lake, 2015 | MIT | training and test |
| [TU-Berlin sketches](https://huggingface.co/datasets/kmewhort/tu-berlin-svgs), Eitz, Hays and Alexa, 2012 | CC BY 4.0 according to the authors' project page | test |

Rivals the notebook compares with: a [DeiT-tiny](https://huggingface.co/JoshuaKelleyDs/quickdraw-DeiT-Distilled-tiny-finetune) (Apache 2.0) and [CLIP](https://github.com/openai/CLIP) (MIT).

## In the video and the tools

Voice: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), a synthetic voice. Tools used while building and testing: AssemblyScript (Apache 2.0), onnxruntime-web (MIT), Playwright (Apache 2.0).

None of these people or companies has endorsed this project.
