# Préparation des découpes : arrière-plans reconstruits (inpainting) + sprites RGBA.
import numpy as np, cv2
from PIL import Image

def fill_holes(m):
    h, w = m.shape; ff = m.copy(); msk = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, msk, (0, 0), 255); return m | cv2.bitwise_not(ff)

def inpaint_full(img, depth, mask, r=12):
    big = cv2.dilate(mask, np.ones((9, 9), np.uint8))
    bg = cv2.inpaint(img, big, r, cv2.INPAINT_TELEA)
    dm = cv2.resize(big, (depth.shape[1], depth.shape[0]), interpolation=cv2.INTER_NEAREST)
    dbg = cv2.inpaint(depth, dm, r, cv2.INPAINT_TELEA)
    return bg, dbg

# --- 03 : la figurine orange (Tab) qui saute
img = cv2.imread('assets/03_espace.jpg'); dep = cv2.imread('depth/03_espace.png', 0)
x0, y0, x1, y1 = 1380, 140, 1820, 590
roi = img[y0:y1, x0:x1].astype(int); B, G, R = roi[..., 0], roi[..., 1], roi[..., 2]
m = (((R - B) > 55) & (R > 110)).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m); k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = np.where(lab == k, 255, 0).astype(np.uint8)
m = fill_holes(m); m = cv2.dilate(m, np.ones((3, 3), np.uint8))
full = np.zeros(img.shape[:2], np.uint8); full[y0:y1, x0:x1] = m
bg, dbg = inpaint_full(img, dep, full, 15)
# lissage de la zone reconstruite (ciel sombre)
zone = cv2.dilate(full, np.ones((31, 31), np.uint8)) > 0
blur = cv2.GaussianBlur(bg, (0, 0), 9); bg[zone] = blur[zone]
cv2.imwrite('cut/03_bg.jpg', bg, [cv2.IMWRITE_JPEG_QUALITY, 93]); cv2.imwrite('cut/03_depth.png', dbg)
alpha = cv2.GaussianBlur(m, (0, 0), 1.0)
spr = np.dstack([img[y0:y1, x0:x1][..., ::-1], alpha]); Image.fromarray(spr).save('cut/03_fig.png')
np.save('cut/03_fig_pos.npy', np.array([x0, y0]))

# --- 02 : le curseur gris qui se désagrège
img = cv2.imread('assets/02_conseil.jpg'); dep = cv2.imread('depth/02_conseil.png', 0)
ox, oy = 1100, 700
poly = np.array([(55, 80), (100, 40), (475, 143), (472, 222), (488, 290), (482, 348), (398, 348), (300, 275), (272, 302), (200, 305), (125, 190)]) + [ox, oy]
pm = np.zeros(img.shape[:2], np.uint8); cv2.fillPoly(pm, [poly.astype(np.int32)], 255)
cm = cv2.dilate(pm, np.ones((5, 5), np.uint8))
rng = np.random.default_rng(3)
f = img.astype(np.float32)
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)[..., None]
ash = cv2.GaussianBlur(gray * 0.28 + f * 0.08, (0, 0), 2.5)
speck = (rng.random(img.shape[:2]) > 0.985)[..., None] * rng.uniform(30, 90, img.shape[:2])[..., None]
ash = ash + rng.normal(0, 6, img.shape) + speck
a_ = (cv2.GaussianBlur(cm, (0, 0), 3).astype(np.float32) / 255)[..., None]
bg = np.clip(f * (1 - a_) + ash * a_, 0, 255).astype(np.uint8)
cv2.imwrite('cut/02_bg.jpg', bg, [cv2.IMWRITE_JPEG_QUALITY, 93])
cv2.imwrite('cut/02_mask.png', cv2.GaussianBlur(cm, (0, 0), 1.2))
print('ok')
