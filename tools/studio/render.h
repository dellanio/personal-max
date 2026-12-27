#pragma once
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;
using F = float;
const F pi = M_PI, tau = pi * 2, deg = pi / 180;
struct V {
  F x = 0, y = 0, z = 0;
  V() = default;
  constexpr V(double x, double y, double z) : x(x), y(y), z(z) {}
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator-() const { return {-x, -y, -z}; }
  V operator*(F v) const { return {x * v, y * v, z * v}; }
  V operator/(F v) const { return {x / v, y / v, z / v}; }
  V& operator+=(V b) { return *this = *this + b; }
  V& operator-=(V b) { return *this = *this - b; }
  F dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  F q() const { return dot(*this); }
  F len() const { return sqrtf(q()); }
  V cross(V b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
  V unit() const { return *this / max(1.e-8f, len()); }
};
const V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1), O{};
V operator*(F a, V v) { return v * a; }
F sat(F x) { return clamp(x, 0.f, 1.f); }
F frac(F x) { return x - floorf(x); }
F smooth(F x) {
  x = sat(x);
  return x * x * (3 - 2 * x);
}
F sm(F x, F a, F b) { return smooth((x - a) / (b - a)); }
F pulse(F t, F a, F b, F c, F d) { return sm(t, a, b) - sm(t, c, d); }
F wave(F t) { return .5f - .5f * cosf(t * tau); }
F sn(F d) { return sinf(d * deg); }
F cs(F d) { return cosf(d * deg); }
template <class T>
T mix(T a, T b, F t) {
  return a + (b - a) * t;
}
struct B {
  V x = X, y = Y, z = Z;
  V operator*(V a) const { return x * a.x + y * a.y + z * a.z; }
  B operator*(const B& b) const { return {*this * b.x, *this * b.y, *this * b.z}; }
  B pitch(F a) const { return {x, y * cs(a) + z * sn(a), z * cs(a) - y * sn(a)}; }
  B yaw(F a) const { return {x * cs(a) - z * sn(a), y, z * cs(a) + x * sn(a)}; }
  B roll(F a) const { return {x * cs(a) + y * sn(a), y * cs(a) - x * sn(a), z}; }
};
const B I{};
B axis(V up, V right = X) {
  up = up.unit();
  if (abs(up.dot(right.unit())) > .999f || right.q() < 1.e-6) right = abs(up.x) < .9 ? X : Z;
  V front = right.cross(up).unit();
  return {up.cross(front), up, front};
}
B facing(V front, V up = Y) {
  front = front.unit();
  if (abs(up.dot(front)) > .999) up = Z;
  V right = up.cross(front).unit();
  return {right, front.cross(right), front};
}
V rgb(int i) { return {double(i >> 16 & 255), double(i >> 8 & 255), double(i & 255)}; }
struct Bound {
  F a = 1e6, b = -1e6, c = 1e6, d = -1e6;
  void add(F x, F y, F dx, F dy) {
    a = min(a, x - dx);
    b = max(b, x + dx);
    c = min(c, y - dy);
    d = max(d, y + dy);
  }
};
struct Camera {
  V side = X, up = Y, toward = Z;
  F az = 33, el = 9, mag = 1, offsetX = 0, offsetY = 0;
  void view(F az1, F el1) {
    az = az1;
    el = el1;
    B rot = I.yaw(az).pitch(-el);
    side = rot.x;
    up = rot.y;
    toward = rot.z;
  }
  V project(V p) const { return {p.dot(side), p.dot(up), p.dot(toward)}; }
};
Camera cam;
struct Pixel {
  F z;
  V c;
};
struct Vertex {
  V p, c;
};
struct Dot {
  V pos;
  F r, s;
};
class Stage {
 public:
  int w = 0, h = 0;
  F scale = 0, cx = 0, cy = 0;
  bool measure = true, boundsOn = true;
  Bound bounds;
  V sun = V(-.52, .79, .44).unit();
  vector<Pixel> img;
  vector<unsigned char> out;
  vector<Dot> shadows;
  void init(int width, int height) {
    w = width;
    h = height;
    img.resize(w * h);
    out.resize(w * h * 3);
    scale = min(w / (bounds.b - bounds.a), h / (bounds.d - bounds.c)) * .883 * cam.mag;
    cx = w * .5 - scale * ((bounds.b + bounds.a) * .5 + cam.offsetX);
    cy = h * .496 + scale * ((bounds.d + bounds.c) * .5 + cam.offsetY);
  }
  void begin() {
    shadows.clear();
    fill(img.begin(), img.end(), Pixel{-1e6, {}});
  }
  void limit(V p, F dx, F dy) {
    if (boundsOn) {
      auto pr = cam.project(p);
      bounds.add(pr.x, pr.y, dx, dy);
    }
  }
  void limit(V p, F r = 0) { limit(p, r, r); }
  void shadow(V c, F radius, F alpha = 1) {
    if (measure || c.y > 1.95 || c.y < -.18 || radius <= .002) return;
    F dist = max(0.f, c.y - radius * .8f);
    shadows.push_back({c, radius, alpha * (1 - sat(dist / 2.2))});
  }
  Vertex vert(V p, V n, V color, F shine) {
    auto q = cam.project(p);
    auto norm = cam.project(n);
    F l = norm.dot(sun), edge = sat(1 - abs(norm.z));
    F light = .69 + .345 * l + .105 * norm.y;
    F spec = sat((l + norm.z) * .833f);
    F sheen = shine * powf(spec, 23);
    F rim = edge * edge * sat(.25f + norm.x * .85f + norm.y * .32f);
    F ambient = sat((p.y + .024f) * 14);
    V col = color * light + V(12, 15, 21) * (.8 - .59 * l) + V(1, .97, .98) * (sheen + rim * 59) +
            V(8, 3, 0) * sat(norm.z) * max(0.f, -norm.y);
    return {{cx + q.x * scale, cy - q.y * scale, q.z}, col * (.68 + .32 * ambient)};
  }
  void tri(Vertex a, Vertex b, Vertex c) {
    V e = b.p - a.p, f = c.p - a.p;
    F det = e.x * f.y - e.y * f.x;
    if (abs(det) < .0001f) return;
    int x0 = max(0, (int)ceilf(min(a.p.x, min(b.p.x, c.p.x)))),
        x1 = min(w - 1, (int)floorf(max(a.p.x, max(b.p.x, c.p.x))));
    int y0 = max(0, (int)ceilf(min(a.p.y, min(b.p.y, c.p.y)))),
        y1 = min(h - 1, (int)floorf(max(a.p.y, max(b.p.y, c.p.y))));
    F inv = 1 / det;
    for (int y = y0; y <= y1; y++) {
      F dy = y - a.p.y;
      for (int x = x0; x <= x1; x++) {
        F dx = x - a.p.x;
        F u = (dx * f.y - dy * f.x) * inv, v = (e.x * dy - e.y * dx) * inv;
        if (u >= -.00002f && v >= -.00002f && u + v <= 1.00002f) {
          F z = a.p.z + u * e.z + v * f.z;
          Pixel& pix = img[y * w + x];
          if (z > pix.z) {
            pix.z = z;
            pix.c = a.c + (b.c - a.c) * u + (c.c - a.c) * v;
          }
        }
      }
    }
  }
  void finish() {
    // A studio floor with a soft contact shadow and a faint infinity cove.
    int sw = (w + 3) / 4, sh = (h + 3) / 4;
    vector<F> shade((sw + 1) * (sh + 1), 0);
    for (const auto& s : shadows) {
      F dist = max(0.f, s.pos.y - s.r);
      V p = cam.project({s.pos.x, 0, s.pos.z});
      for (int pass = 0; pass < 2; pass++) {
        F rad = (s.r * (pass ? 2.2 : 1.3) + dist * (pass ? 1.1 : .47) + .009);
        F rx = max(1.f, rad * scale * .25f);
        F ry = max(1.3f, rx * (sn(cam.el) * .85f + .15f));
        F sx = (cx + p.x * scale + (.14 * dist * scale)) * .25,
          sy = (cy - p.y * scale + .024 * scale * dist) * .25;
        F gain = s.r / rad;
        gain *= gain * s.s * (pass ? .39 : .85);
        for (int y = max(0, (int)(sy - 1.6 * ry)); y <= min(sh, (int)(sy + 1.6 * ry)); y++) {
          F dy = (y - sy) / ry;
          for (int x = max(0, (int)(sx - 1.6 * rx)); x <= min(sw, (int)(sx + 1.6 * rx)); x++) {
            F dx = (x - sx) / rx;
            F f = sat(1 - .39 * (dx * dx + dy * dy));
            shade[y * (sw + 1) + x] += gain * f * f * f;
          }
        }
      }
    }
    const int dt = max(1, int(scale * .013));
    const int ds[] = {dt,
                      dt * w,
                      -dt,
                      -dt * w,
                      2 * dt * w + 2 * dt,
                      2 * dt * w - 2 * dt,
                      -2 * dt * w + 2 * dt,
                      -2 * dt * w - 2 * dt};
    for (int y = 0; y < h; y++) {
      F v = F(y) / h;
      F horizon = cy / float(h) - .44 * sn(cam.el);
      F floor = sm(v, horizon - .14, horizon + .04);
      V bg = mix(V(220, 227, 234), V(251, 252, 252), sat(v / max(.1f, horizon)));
      bg = mix(bg, V(217, 225, 232), floor * .77);
      for (int x = 0; x < w; x++) {
        auto& px = img[y * w + x];
        V color;
        if (px.z < -1000) {
          F dx = F(x) / w - .42f;
          int k = (y / 4) * (sw + 1) + (x / 4);
          F t = F(x % 4) * .25f, u = F(y % 4) * .25f;
          F a = mix(mix(shade[k], shade[k + 1], t), mix(shade[k + sw + 1], shade[k + sw + 2], t), u);
          color = bg - V(30, 28, 23) * (dx * dx) - V(139, 134, 124) * (a / (1 + a));
        } else {
          F ao = 0;
          if (x >= 2 * dt && x < w - 2 * dt && y >= 2 * dt && y < h - 2 * dt) {
            for (int step : ds) {
              F delta = img[y * w + x + step].z - px.z;
              ao += sat((delta - .014f) * 13) * sat((.30f - delta) * 5.f);
            }
          }
          color = px.c * (1 - ao * .044);
        }
        auto dst = out.data() + (y * w + x) * 3;
        dst[0] = clamp(int(color.x + .5), 0, 255);
        dst[1] = clamp(int(color.y + .5), 0, 255);
        dst[2] = clamp(int(color.z + .5), 0, 255);
      }
    }
  }
} stage;
// Variable elliptical cross sections along the local Y axis. Each ring is
// (height, half width, half depth, forward offset, lateral offset).
struct Ring {
  F y, w, d, z, x;
  Ring(double y, double w, double d, double z = 0, double x = 0) : y(y), w(w), d(d), z(z), x(x) {}
};
void loft(V pos, B frame, initializer_list<Ring> sections, int color, F shine = 8, int N = 22) {
  V col = rgb(color);
  const Ring *first = sections.begin(), *last = sections.end() - 1;
  Vertex prev[48], row[48];
  if (stage.measure) {
    for (auto& r : sections) {
      auto p = pos + frame * V(r.x, r.y, r.z);
      auto extent = [&](V ax) {
        F s = frame.x.dot(ax) * r.w, t = frame.z.dot(ax) * r.d;
        return sqrtf(s * s + t * t);
      };
      stage.limit(p, extent(cam.side), extent(cam.up));
    }
    return;
  }
  for (auto ri = first; ri <= last; ri++) {
    const Ring &r = *ri, &a = *(ri == first ? ri : ri - 1), &b = *(ri == last ? ri : ri + 1);
    V mid = pos + frame * V(r.x, r.y, r.z);
    for (int i = 0; i < N; i++) {
      F co = cosf(tau * i / N), si = sinf(tau * i / N);
      V p = mid + frame.x * (r.w * co) + frame.z * (r.d * si);
      V across = {-si * max(.0001f, r.w), 0, co * max(.0001f, r.d)};
      V rise = {(b.w - a.w) * co + b.x - a.x, b.y - a.y, (b.d - a.d) * si + b.z - a.z};
      V n = frame * rise.cross(across).unit();
      row[i] = stage.vert(p, n, col, shine);
    }
    if (ri != first) {
      for (int i = 0; i < N; i++) {
        int j = (i + 1) % N;
        stage.tri(prev[i], prev[j], row[j]);
        stage.tri(prev[i], row[j], row[i]);
      }
    }
    copy(row, row + N, prev);
  }
}
void oval(V p, B b, F rx, F ry, F rz, int color, F shine = 8, int N = 18) {
  if (stage.measure) {
    auto ext = [&](V s) {
      F x = s.dot(b.x) * rx, y = s.dot(b.y) * ry, z = s.dot(b.z) * rz;
      return sqrtf(x * x + y * y + z * z);
    };
    stage.limit(p, ext(cam.side), ext(cam.up));
    return;
  }
  Vertex prev[40], row[40];
  V col = rgb(color);
  int M = N / 2;
  for (int j = 0; j <= M; j++) {
    F sa = sinf(pi * (F(j) / M - .5)), ca = cosf(pi * (F(j) / M - .5));
    for (int i = 0; i < N; i++) {
      F x = ca * cosf(tau * i / N), z = ca * sinf(tau * i / N);
      V n = (b * V(x / rx, sa / ry, z / rz)).unit();
      row[i] = stage.vert(p + b * V(x * rx, sa * ry, z * rz), n, col, shine);
    }
    if (j > 0)
      for (int i = 0; i < N; i++) {
        int k = (i + 1) % N;
        stage.tri(prev[i], prev[k], row[k]);
        stage.tri(prev[i], row[k], row[i]);
      }
    copy(row, row + N, prev);
  }
}
void ball(V p, F r, int c, F shine = 9, int N = 16) { oval(p, I, r, r, r, c, shine, N); }
void rod(V a, V b, F radius, int col, F shine = 10, int n = 14) {
  if ((b - a).q() < 1e-9) return;
  B frame = axis(b - a);
  F len = (b - a).len();
  loft(a, frame, {{0, 0, 0}, {0, radius, radius}, {len, radius, radius}, {len, 0, 0}}, col, shine, n);
}
void capsule(V a, V b, F r, int col) {
  rod(a, b, r, col, 7, 12);
  ball(a, r, col, 6, 10);
  ball(b, r, col, 6, 10);
}
void box(V p, B b, V half, int color, F shine = 6) {
  for (int sign : {-1, 1}) {
    V a = b.x * half.x, c = b.z * half.z, d = b.y * half.y;
    for (auto face : {array<V, 4>{a * sign, d, c, b.x * sign}, array<V, 4>{d * sign, a, c, b.y * sign},
                      array<V, 4>{c * sign, a, d, b.z * sign}}) {
      V mid = p + face[0], s = face[1], t = face[2];
      Vertex pts[4];
      int i = 0;
      for (auto corner : {mid + s + t, mid + s - t, mid - s - t, mid - s + t}) {
        if (stage.measure)
          stage.limit(corner);
        else
          pts[i++] = stage.vert(corner, face[3], rgb(color), shine);
      }
      if (!stage.measure) {
        stage.tri(pts[0], pts[1], pts[2]);
        stage.tri(pts[0], pts[2], pts[3]);
      }
    }
  }
}
template <class Fn>
void tube(int steps, Fn point, F radius, int color) {
  V last = point(0);
  if (stage.measure) {
    for (int i = 0; i <= steps; i++) stage.limit(point(F(i) / steps), radius);
    return;
  }
  for (int i = 1; i <= steps; i++) {
    V next = point(F(i) / steps);
    if ((last - next).q() > 1e-9) rod(last, next + (next - last).unit() * radius * .35, radius, color, 9, 9);
    last = next;
  }
}
