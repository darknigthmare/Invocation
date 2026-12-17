#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationBlockout.generated.h"
class UStaticMesh;
UCLASS()
class ABYSSARIUM_API AInvocationBlockout : public AActor {
 GENERATED_BODY()
public:
 AInvocationBlockout();
 virtual void OnConstruction(const FTransform& Transform) override;
private:
 UPROPERTY() TObjectPtr<UStaticMesh> Cube;
 void Box(FName Name,FVector Center,FVector Size);
 void Room(const FString& Name,FVector Center);
};
