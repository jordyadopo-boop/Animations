# Cartes de profondeur (Depth Anything V2 small, ONNX) pour la parallaxe 2.5D.
import sys, glob, os, numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
model = sys.argv[1]
sess = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
inp = sess.get_inputs()[0].name
for f in sorted(glob.glob('assets/*.jpg')):
    im = Image.open(f).convert('RGB'); W, H = im.size
    x = np.asarray(im.resize((924, 518), Image.BICUBIC), np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    d = sess.run(None, {inp: x.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze()
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    out = Image.fromarray((d * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    out.save('depth/' + os.path.basename(f).replace('.jpg', '.png')); print(f)
