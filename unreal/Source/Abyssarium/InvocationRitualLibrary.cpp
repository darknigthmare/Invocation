#include "InvocationRitualLibrary.h"
#include "InvocationRitualPlayback.h"

FName UInvocationRitualLibrary::ManifestationSignature(const FString& ArchetypeId, bool bEcho, bool bArticulated)
{
    const char* Id = Abyssarium::Ritual::Signature(TCHAR_TO_UTF8(*ArchetypeId), bEcho, bArticulated);
    return FName(UTF8_TO_TCHAR(Id));
}

FInvocationRitualFrame UInvocationRitualLibrary::SampleManifestation(double Seconds, bool bSoftFlashes, bool bMotion)
{
    return FInvocationRitualFrame::FromSample(Abyssarium::Ritual::Sample(Seconds, bSoftFlashes, bMotion));
}

FInvocationRitualFrame FInvocationRitualFrame::FromSample(const Abyssarium::Ritual::Frame& Sample)
{
    FInvocationRitualFrame Result;
    Result.Phase = Sample.Phase;
    Result.PhaseProgress = Sample.Progress;
    Result.NormalizedAge = Sample.Age;
    Result.LightFactor = Sample.Light;
    Result.VisualScale = Sample.Scale;
    return Result;
}
