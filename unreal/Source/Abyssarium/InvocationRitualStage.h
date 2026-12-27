#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationRitualStage.generated.h"

class UCameraComponent;
class UInvocationManifestationComponent;
class UStaticMeshComponent;

/** Local presentation bench. No altar, inventory, spawn, random generation or transfer. */
UCLASS(BlueprintType)
class ABYSSARIUM_API AInvocationRitualStage : public AActor
{
    GENERATED_BODY()

public:
    AInvocationRitualStage();

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Ritual")
    TObjectPtr<UInvocationManifestationComponent> Manifestation;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Ritual")
    TObjectPtr<UStaticMeshComponent> Visual;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Ritual")
    TObjectPtr<UCameraComponent> Camera;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    FName Archetype = TEXT("INF-3");

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual", meta=(ClampMin="0", ClampMax="3.6"))
    double ReviewSeconds = 1.91;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Ritual")
    bool bAutoPlay = false;

    UFUNCTION(CallInEditor, BlueprintCallable, Category="Ritual")
    void PreviewPose();

    UFUNCTION(CallInEditor, BlueprintCallable, Category="Ritual")
    void PlayRitual();

    UFUNCTION(CallInEditor, BlueprintCallable, Category="Ritual")
    void StopRitual();

    UFUNCTION(CallInEditor, Category="Ritual")
    void ExportMeasurements();

    UFUNCTION(CallInEditor, Category="Ritual")
    void CheckBindings();

protected:
    virtual void BeginPlay() override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;

private:
    bool LoadPose(FName Id);
    TWeakObjectPtr<AActor> PreviousView;
};
