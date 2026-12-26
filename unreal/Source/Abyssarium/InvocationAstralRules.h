#pragma once

// C++17 preview of prototype/astral.py and World.distill. No engine state.
#include <array>
#include <cstddef>
#include <cstdint>
#include <string_view>

namespace Abyssarium::Astral
{
struct Point
{
    std::int32_t X;
    std::int32_t Y;
};

inline constexpr std::array<Point, 5> Stars{{
    {120, 265}, {290, 750}, {500, 135}, {710, 750}, {880, 265}
}};
inline constexpr int Radius = 120;
inline constexpr int MaxSamples = 300;
inline constexpr int TargetMl = 60;

// Only the selected liquid participates. A sealed vial always contains 100 ml.
struct Stock
{
    int OpenMl;
    int Sealed;
    int Crystals;
};

struct Preview
{
    Stock After;
    const char* Error = nullptr;
    const char* Direction = "";
    const char* Tail = "";
    const char* Palette = "";
    int Score = 0;
    int Grade = 0;
    int StabilityPercent = 0;
    int ScalePercent = 0;
    int Wings = 0;
};

// Floor the Euclidean distance of each retained sample before summing.
// The bounded integer search is independent of engine fast-math settings.
constexpr int Distance(int Squared)
{
    int Low = 0, High = Radius + 1;
    while (High - Low > 1)
    {
        const int Mid = (Low + High) / 2;
        if (Mid * Mid <= Squared) Low = Mid;
        else High = Mid;
    }
    return Low;
}

// Sample can be Point or Unreal's FIntPoint. No sampling or interpolation
// here: the saved integer path, including any gaps, is the source of truth.
template <class Sample>
Preview Evaluate(std::string_view Liquid, int DoseMl, const Sample* Path, int Count, Stock Before)
{
    if (Liquid != "LIQ-001" && Liquid != "LIQ-002") return {Before, "Invalid astral liquid"};
    if (DoseMl < 20 || DoseMl > 100) return {Before, "Invalid astral dose"};
    constexpr auto StarCount = Stars.size();
    if (!Path || Count < static_cast<int>(StarCount) || Count > MaxSamples) return {Before, "Invalid astral path"};
    for (int I = 0; I < Count; ++I)
    {
        const auto& P = Path[I];
        if (P.X < 0 || P.X > 1000 || P.Y < 0 || P.Y > 1000) return {Before, "Invalid astral path"};
    }

    std::size_t Visited = 0, Last = StarCount;
    bool Reverse = false;
    std::array<int, Stars.size()> Best{};
    for (int I = 0; I < Count; ++I)
    {
        for (std::size_t J = 0; J < StarCount; ++J)
        {
            const int DX = Path[I].X - Stars[J].X;
            const int DY = Path[I].Y - Stars[J].Y;
            const int D2 = DX * DX + DY * DY;
            if (D2 > Radius * Radius) continue;

            // Off-disc samples leave Last unchanged, even after a pause.
            if (Last != J)
            {
                if (Visited == 0) Reverse = J == StarCount - 1;
                if (Visited == StarCount || J != (Reverse ? StarCount - 1 - Visited : Visited))
                    return {Before, "Incomplete astral crown"};
                ++Visited;
                Last = J;
                Best[J] = D2;
            }
            else if (D2 < Best[J]) Best[J] = D2;
            break;
        }
    }
    if (Visited != StarCount) return {Before, "Incomplete astral crown"};
    if (Before.OpenMl < 0 || Before.OpenMl >= 100 || Before.Sealed < 0 || Before.Crystals < 0)
        return {Before, "Invalid astral stock"};

    int Sum = 0;
    for (const int D2 : Best) Sum += Distance(D2);
    Preview Result{Before};
    Result.Direction = Reverse ? "reverse" : "forward";
    Result.Tail = Reverse ? "feathered" : "spined";
    Result.Palette = Liquid == "LIQ-001" ? "ember" : "verdigris";
    Result.Score = 100 - Sum / 6;
    Result.Grade = Result.Score >= 90 ? 3 : Result.Score >= 70 ? 2 : 1;
    const int Penalty = DoseMl > TargetMl ? DoseMl - TargetMl : TargetMl - DoseMl;
    Result.StabilityPercent = 70 + 10 * Result.Grade - Penalty;
    Result.ScalePercent = DoseMl < 50 ? 75 : DoseMl > 70 ? 125 : 100;
    Result.Wings = Result.Grade == 3 ? 4 : 2;

    // Keep a valid crown visible even when the player must restock.
    const bool OpensVial = DoseMl > Before.OpenMl;
    if (Before.Crystals == 0) Result.Error = "Missing astral crystal";
    else if (OpensVial && Before.Sealed == 0) Result.Error = "Missing astral vial";
    else
    {
        Result.After.OpenMl = Before.OpenMl - DoseMl + (OpensVial ? 100 : 0);
        Result.After.Sealed -= OpensVial ? 1 : 0;
        --Result.After.Crystals;
    }
    return Result;
}
}
