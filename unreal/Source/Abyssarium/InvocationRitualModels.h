#pragma once

#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "InvocationRitualModels.generated.h"

class UNiagaraSystem;
class UStaticMesh;
class USkeletalMesh;
class UAnimSequence;
class UMaterialInterface;

/** One watch resident. Keep the clips on their original skeleton. */
USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationPerformance
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TObjectPtr<USkeletalMesh> Body = nullptr;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TMap<FName, TObjectPtr<UAnimSequence>> Motions;

    bool IsComplete() const;
};

/** Shared watch poses and optional performances. The archetype selects a visual, never a gameplay rig or genome. */
UCLASS(BlueprintType)
class ABYSSARIUM_API UInvocationRitualModels : public UDataAsset
{
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TMap<FName, TObjectPtr<UStaticMesh>> Models;

    /** Separate from the fixed poses used by the comparison camera and reduced motion. */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TMap<FName, FInvocationPerformance> Performances;

    UFUNCTION(BlueprintCallable, Category="Invocation|Ritual")
    bool ValidatePerformances(TArray<FString>& Errors) const;

    /** Import orientation correction shared by the altar and the comparison camera, in degrees. */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    float ModelYaw = 0.f;

    /** Vertex-colour enamel used by the local geometry if spawning the system is unavailable. */
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TObjectPtr<UMaterialInterface> Enamel;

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
