#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TimerManager.h"
#include "InvocationTypes.h"
#include "InvocationCreature.generated.h"
class UStaticMeshComponent;
class USkeletalMeshComponent;
class UInvocationRitualModels;
class UInvocationManifestationComponent;
UCLASS()
class ABYSSARIUM_API AInvocationCreature : public AActor {
 GENERATED_BODY()
public:
 AInvocationCreature();
 bool InitializeCreature(const FString& Id,int32 Seed);
 void BeginManifestation(UInvocationManifestationComponent* Presentation);
 UFUNCTION(BlueprintCallable, Category="Invocation|Ritual") void CancelManifestation();
 virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) FString ArchetypeId;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 GenomeSeed=0;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) EInvocationRig Rig=EInvocationRig::Biped;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 EyeCount=2;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 LimbCount=2;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) float SizeFactor=1.f;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 Energy=100;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 Stress=0;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 Trust=50;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) FString Behavior=TEXT("idle");
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) int32 Products=0;
 UFUNCTION(BlueprintCallable) void SimulateCycle(bool Powered,bool Suitable);
 UFUNCTION(BlueprintCallable) void ReceiveCare();

 /** A single response to the visitor, without changing simulation or inventory. */
 UFUNCTION(BlueprintCallable, Category="Invocation|Ritual") bool InviteToPlay();
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Invocation|Ritual") FName CurrentMotion;
private:
 int32 Age=0;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Body;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Mesh;
 UPROPERTY(VisibleAnywhere) TObjectPtr<USkeletalMeshComponent> Performer;
 UPROPERTY(Transient) TObjectPtr<UInvocationRitualModels> PerformanceBank;
 TWeakObjectPtr<UInvocationManifestationComponent> ActivePresentation;
 FTimerHandle Reaction;
 void ResumeBehavior();
 bool PlayMotion(FName Name, bool bLoop);
};
