#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationTypes.h"
#include "InvocationCreature.generated.h"
class UStaticMeshComponent;
UCLASS()
class ABYSSARIUM_API AInvocationCreature : public AActor {
 GENERATED_BODY()
public:
 AInvocationCreature();
 bool InitializeCreature(const FString& Id,int32 Seed);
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
private:
 int32 Age=0;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Mesh;
};
