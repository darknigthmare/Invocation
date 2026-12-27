#pragma once

// Pure local-space geometry shared by the runtime fallback and the probe.
// Output axes are Unreal X,Y,Z (cm). No clock integration or random state.
#include <algorithm>
#include <array>
#include <cmath>

namespace Abyssarium::Ritual::Glass
{
constexpr int Count = 42;
constexpr int Corners = 24;

struct Point
{
    float X, Y, Z;
};

struct Vertex
{
    Point Position;
    float Edge, Tint, Alpha;
};

using Shard = std::array<Vertex, Corners>;
using Cloud = std::array<Shard, Count>;

inline float smoothstep(float Low, float High, float X)
{
    const float T = std::clamp((X - Low) / (High - Low), 0.f, 1.f);
    return T * T * (3.f - 2.f * T);
}

struct Pose
{
    float X, Y, Z, Tumble, Roll, Scale, Impact;
};

inline Pose SamplePose(int ChipIndex, float RitualAge, float Cue)
{
    using std::abs;
    using std::clamp;
    using std::exp;
    using std::floor;
    using std::max;
    using std::min;
    float OutX, OutY, OutZ, Tumble, Roll, Crumble, Impact;
#include "../../Niagara/WatchShards.ush"
    return {OutX, OutY, OutZ, Tumble, Roll, Crumble, Impact};
}

inline Cloud BuildInlay()
{
    Cloud Result{};
    constexpr float Tints[] = {.28f, .6f, .35f, .76f};
    for (int I = 0; I < Count; ++I)
    {
        const float Inner = -.061f - .023f * static_cast<float>(std::sin(I * 2.7));
        const float Outer = .08f + .029f * static_cast<float>(std::cos(I * 1.7));
        const float Cut = .5f + .5f * static_cast<float>(std::sin(I * 3.43));
        const Point Rim[] = {
            {-.108f, .033f, Inner},
            {.055f + .064f * Cut, .013f, Inner * .76f},
            {.069f * Cut, .029f, Outer * 1.29f},
            {-.105f + .064f * Cut, .019f, Outer * .44f}
        };
        const Point Peak = {
            .036f * static_cast<float>(std::sin(I * 3.1)),
            .116f + .029f * static_cast<float>(std::cos(I)), .009f
        };
        auto& Stone = Result[I];
        for (int J = 0; J < 4; ++J)
        {
            const Point A = Rim[J], B = Rim[(J + 1) % 4];
            Stone[6 * J] = {A, 1, Tints[J], 0};
            Stone[6 * J + 1] = {B, 1, Tints[J], 0};
            Stone[6 * J + 2] = {Peak, 0, Tints[J], 0};
            Stone[6 * J + 3] = {A, 1, .08f, 0};
            Stone[6 * J + 4] = {{0, 0, 0}, 0, .08f, 0};
            Stone[6 * J + 5] = {B, 1, .08f, 0};
        }
    }
    return Result;
}

inline void Scatter(Cloud& Result, float Age, float Cue, float ViewX, float ViewY, float FlashGain)
{
    static const Cloud Rest = BuildInlay();
    const float Envelope = smoothstep(0, .42f, Cue) * (1 - smoothstep(2.85f, 4.f, Cue));
    const float Range = std::max(1.f, std::hypot(ViewX, ViewY));
    for (int I = 0; I < Count; ++I)
    {
        const Pose P = SamplePose(I, Age, Cue);
        const float Radius = std::hypot(P.X, P.Y);
        const float Ax = P.X / Radius, Ay = P.Y / Radius;
        const float Facing = (Ax * ViewX + Ay * ViewY) / Range;
        const float Attenuate = 1 - .7f * smoothstep(.55f, .99f, Facing) * smoothstep(49.1f, 108.1f, P.Z);
        const float Alpha = .62f * P.Scale * Attenuate * (1 + .68f * P.Impact) * Envelope * FlashGain;
        const float Sn = std::sin(P.Tumble), Cs = std::cos(P.Tumble);
        const float Sr = std::sin(P.Roll), Cr = std::cos(P.Roll);
        for (int J = 0; J < Corners; ++J)
        {
            const Vertex& V = Rest[I][J];
            const Point A = V.Position;
            const float Y = Cs * A.Y - Sn * A.Z;
            const float Depth = Sn * A.Y + Cs * A.Z;
            const float X = Cr * A.X - Sr * Depth;
            const float Z = Sr * A.X + Cr * Depth;
            const float S = 100.f * P.Scale;
            Result[I][J] = {{
                P.X + S * (Ax * Z - Ay * X),
                P.Y + S * (Ay * Z + Ax * X),
                P.Z + S * Y
            }, V.Edge, V.Tint, Alpha};
        }
    }
}
}
