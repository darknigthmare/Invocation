#pragma once

#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "InvocationRitualModels.generated.h"

class UNiagaraSystem;
class UStaticMesh;

/** Shared static watch poses. The archetype selects a visual, never a gameplay rig or genome. */
UCLASS(BlueprintType)
class ABYSSARIUM_API UInvocationRitualModels : public UDataAsset
{
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TMap<FName, TObjectPtr<UStaticMesh>> Models;

    /** Import orientation correction shared by the altar and the comparison camera, in degrees. */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    float ModelYaw = 0.f;

    /** Optional shared graph. Only used for a recognised resident, before the signature fallback. */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TObjectPtr<UNiagaraSystem> Particles;

    /** Matches the Species uniform of the web manifestation. Pass NAME_None to keep an echo on the generic graph. */
    static int32 Species(FName Archetype);

    UFUNCTION(BlueprintCallable, Category="Invocation|Ritual")
    bool ValidateBindings(TArray<FString>& Errors) const;

    UFUNCTION(CallInEditor, Category="Invocation|Ritual")
    void CheckBindings() const;
};
