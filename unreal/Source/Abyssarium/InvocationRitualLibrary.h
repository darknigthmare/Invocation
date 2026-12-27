#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "InvocationRitualClock.h"
#include "InvocationRitualLibrary.generated.h"

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationRitualFrame
{
    GENERATED_BODY()

    static FInvocationRitualFrame FromSample(const Abyssarium::Ritual::Frame& Sample);

    // -1 outside the event. Otherwise anticipation, apparition, stabilisation, residue.
    UPROPERTY(BlueprintReadOnly, Category="Ritual") int32 Phase = -1;
    UPROPERTY(BlueprintReadOnly, Category="Ritual") double PhaseProgress = 0;
    UPROPERTY(BlueprintReadOnly, Category="Ritual") double NormalizedAge = 0;
    UPROPERTY(BlueprintReadOnly, Category="Ritual") double LightFactor = 0;
    UPROPERTY(BlueprintReadOnly, Category="Ritual") double VisualScale = 1;
};

UCLASS()
class ABYSSARIUM_API UInvocationRitualLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Cosmetic lookup only. The caller must already have checked pack access. */
    UFUNCTION(BlueprintPure, Category="Invocation|Ritual")
    static FName ManifestationSignature(const FString& ArchetypeId, bool bEcho = false, bool bArticulated = false);

    /** Sample the four stages without replaying the summon. Drive the mesh only, never the collision capsule. */
    UFUNCTION(BlueprintPure, Category="Invocation|Ritual")
    static FInvocationRitualFrame SampleManifestation(double Seconds, bool bSoftFlashes, bool bMotion);
};
