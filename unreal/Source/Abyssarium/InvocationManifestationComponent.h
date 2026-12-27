#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "Engine/DataAsset.h"
#include "InvocationRitualLibrary.h"
#include "InvocationRitualPlayback.h"
#include "InvocationManifestationComponent.generated.h"

class UAudioComponent;
class UInvocationManifestationWidget;
class UInvocationRitualModels;
class UInvocationSealComponent;
class UMeshComponent;
class UNiagaraComponent;
class UNiagaraSystem;
class UPointLightComponent;
class USoundBase;

/** Shared, optional sound references. An explicit cue in Styles wins over the bank. */
UCLASS(BlueprintType)
class ABYSSARIUM_API UInvocationManifestationAudioBank : public UDataAsset
{
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TMap<FName, TObjectPtr<USoundBase>> Sounds;

    UFUNCTION(BlueprintPure, Category="Invocation|Ritual")
    USoundBase* FindCue(FName Signature, int32 Phase) const;
};

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationPhaseCue
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TObjectPtr<USoundBase> Sound = nullptr;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    FText Caption;
};

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationManifestationStyle
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    TObjectPtr<UNiagaraSystem> Particles = nullptr;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    FLinearColor Color = FLinearColor::White;

    /** Anticipation, apparition, stabilisation, residue. */
    UPROPERTY(EditAnywhere, EditFixedSize, BlueprintReadOnly, Category="Ritual")
    TArray<FInvocationPhaseCue> Cues;
};

/** One local presentation per altar. Owns no inventory, genome or save state. */
UCLASS(ClassGroup=(Invocation), meta=(BlueprintSpawnableComponent))
class ABYSSARIUM_API UInvocationManifestationComponent : public UActorComponent
{
    GENERATED_BODY()

public:
    UInvocationManifestationComponent();

    /** Call after committing a birth. Only a separate collision-free visual may be animated. */
    UFUNCTION(BlueprintCallable, Category="Invocation|Ritual")
    bool PlayManifestation(UMeshComponent* Visual, FName Signature, FName Archetype = NAME_None);

    UFUNCTION(BlueprintCallable, Category="Invocation|Ritual")
    void CancelManifestation();

    UFUNCTION(BlueprintPure, Category="Invocation|Ritual")
    bool IsPlayingManifestation() const { return Playback.IsPlaying(); }

    bool IsPresenting(const UMeshComponent* Visual) const;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    TMap<FName, FInvocationManifestationStyle> Styles;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    TObjectPtr<UInvocationManifestationAudioBank> AudioBank;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    TObjectPtr<UInvocationRitualModels> ModelBank;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    TSubclassOf<UInvocationManifestationWidget> WidgetClass;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    bool bMotion = true;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    bool bSoftFlashes = false;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual")
    bool bCaptions = false;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual", meta=(ClampMin="0", ClampMax="1"))
    float Volume = 1.f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Invocation|Ritual", meta=(ClampMin="0"))
    float PeakIntensity = 1000.f;

    UPROPERTY(Transient, BlueprintReadOnly, Category="Invocation|Ritual")
    FInvocationRitualFrame CurrentFrame;

protected:
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* TickFunction) override;
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
    virtual void OnUnregister() override;

private:
    void Apply(const Abyssarium::Ritual::Update& Update);
    void StopVoice();

    Abyssarium::Ritual::Playback Playback;
    double StartedAt = 0;
    FName CurrentSignature;
    FVector OriginalScale = FVector::OneVector;
    TWeakObjectPtr<UMeshComponent> Target;

    UPROPERTY(Transient)
    FInvocationManifestationStyle Style;

    UPROPERTY(Transient)
    TObjectPtr<UNiagaraComponent> Effect;

    UPROPERTY(Transient)
    TObjectPtr<UInvocationSealComponent> Inlay;

    UPROPERTY(Transient)
    TObjectPtr<UPointLightComponent> Light;

    UPROPERTY(Transient)
    TObjectPtr<UAudioComponent> Voice;

    UPROPERTY(Transient)
    TObjectPtr<UInvocationManifestationWidget> Widget;
};
