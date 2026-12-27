#pragma once

#include "InvocationRitualClock.h"
#include <string_view>

namespace Abyssarium::Ritual
{
// Classification is purely cosmetic. It cannot grant access to an archetype.
inline const char* Signature(std::string_view Id, bool Echo, bool Articulated)
{
    const auto Prefix = Id.substr(0, Id.find('-'));
    if (Echo || Prefix == "SPE") return "spectral";
    if (Prefix == "INF" || Prefix == "DLC05") return "infernal";
    if (Prefix == "COS" || Prefix == "DLC06") return "cosmic";
    if (Prefix == "NEC") return "organic";
    if (Prefix == "CYB" || Prefix == "BIO" || Prefix == "ART" || Prefix == "DLC09") return "mechanical";
    if (Prefix == "KAW" || Prefix == "DLC07") return "kawaii";
    if (Prefix == "CHI" || Prefix == "DLC08") return "chibi";
    if (Prefix == "JOK" || Prefix == "DLC10") return "joke";
    return Articulated ? "mechanical" : "organic";
}

struct Update
{
    Frame Value;
    bool Entered = false;
    bool Finished = false;
};

class Playback
{
public:
    bool IsPlaying() const { return Running; }

    Update Start(bool SoftFlashes, bool Motion)
    {
        Soft = SoftFlashes;
        Animate = Motion;
        Running = true;
        Phase = -1;
        Elapsed = 0;
        return Advance(0);
    }

    // One sample per displayed frame. A hitch must not queue sounds from missed phases.
    Update Advance(double Seconds)
    {
        if (!Running) return {};
        if (Seconds < Elapsed) Seconds = Elapsed;
        Elapsed = Seconds;
        const Frame Value = Sample(Seconds, Soft, Animate);
        if (Value.Phase < 0) return {{}, false, Cancel()};
        const bool Entered = Value.Phase != Phase;
        Phase = Value.Phase;
        return {Value, Entered, false};
    }

    bool Cancel()
    {
        const bool WasRunning = Running;
        Running = false;
        return WasRunning;
    }

private:
    bool Soft = false;
    bool Animate = false;
    bool Running = false;
    int Phase = -1;
    double Elapsed = 0;
};
}
