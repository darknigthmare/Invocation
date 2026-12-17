#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "InvocationCharacter.generated.h"
class UCameraComponent;
UCLASS()
class ABYSSARIUM_API AInvocationCharacter : public ACharacter {
 GENERATED_BODY()
public:
 AInvocationCharacter();
 virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
 UFUNCTION(BlueprintCallable, Category="Invocation|Interaction")
 AActor* FindInteractable() const;
 UFUNCTION(BlueprintCallable, Category="Invocation|Interaction")
 void TryInteract();
protected:
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UCameraComponent> Camera;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, meta=(ClampMin="0",ClampMax="1000")) float InteractionDistance=250.f;
 void MoveForward(float Value);
 void MoveRight(float Value);
 void Turn(float Value);
 void LookUp(float Value);
};
