import * as THREE from 'three/webgpu'
import { Game } from './Game.js'

/**
 * NEXUS HIRA - lightweight procedural player prototype.
 * Replace this mesh with the final custom GLB character when ready.
 */
export class HumanCharacter
{
    constructor()
    {
        this.game = Game.getInstance()
        this.group = new THREE.Group()
        this.group.name = 'NEXUS_HIRA_PLAYER'
        this.visual = new THREE.Group()
        this.group.add(this.visual)

        const dark = new THREE.MeshStandardMaterial({ color: 0x252536, roughness: 0.82 })
        const accent = new THREE.MeshStandardMaterial({ color: 0x7b42ff, roughness: 0.55, emissive: 0x16003d })
        const skin = new THREE.MeshStandardMaterial({ color: 0xb98262, roughness: 0.9 })
        const shoe = new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.9 })

        const addPart = (geometry, material, position, name) =>
        {
            const mesh = new THREE.Mesh(geometry, material)
            mesh.position.set(...position)
            mesh.name = name
            // The player is small on screen; avoid adding extra shadow-map work.
            mesh.castShadow = false
            mesh.receiveShadow = false
            this.visual.add(mesh)
            return mesh
        }

        addPart(new THREE.CapsuleGeometry(0.28, 0.55, 3, 7), dark, [0, 1.15, 0], 'torso')
        addPart(new THREE.SphereGeometry(0.22, 12, 8), skin, [0, 1.82, 0], 'head')
        addPart(new THREE.BoxGeometry(0.12, 0.07, 0.025), accent, [0, 1.2, 0.285], 'HIRA chest mark')

        this.leftLeg = new THREE.Group()
        this.leftLeg.position.set(-0.13, 0.78, 0)
        this.visual.add(this.leftLeg)
        const leftLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 3, 6), dark)
        leftLegMesh.position.y = -0.22
        this.leftLeg.add(leftLegMesh)
        const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.32), shoe)
        leftShoe.position.set(0, -0.49, 0.07)
        this.leftLeg.add(leftShoe)

        this.rightLeg = new THREE.Group()
        this.rightLeg.position.set(0.13, 0.78, 0)
        this.visual.add(this.rightLeg)
        const rightLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 3, 6), dark)
        rightLegMesh.position.y = -0.22
        this.rightLeg.add(rightLegMesh)
        const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.32), shoe)
        rightShoe.position.set(0, -0.49, 0.07)
        this.rightLeg.add(rightShoe)

        this.leftArm = new THREE.Group()
        this.leftArm.position.set(-0.34, 1.42, 0)
        this.visual.add(this.leftArm)
        const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.43, 3, 6), dark)
        leftArmMesh.position.y = -0.24
        this.leftArm.add(leftArmMesh)

        this.rightArm = new THREE.Group()
        this.rightArm.position.set(0.34, 1.42, 0)
        this.visual.add(this.rightArm)
        const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.43, 3, 6), dark)
        rightArmMesh.position.y = -0.24
        this.rightArm.add(rightArmMesh)

        const spawn = this.game.respawns.getDefault()
        this.group.position.set(spawn.position.x + 2.2, 0, spawn.position.z)
        this.game.scene.add(this.group)

        this.moveDirection = new THREE.Vector3()
        this.forwardVector = new THREE.Vector3()
        this.rightVector = new THREE.Vector3()
        this.walkTime = 0
        this.speed = 4.2
        this.verticalVelocity = 0
        this.isGrounded = true
        this.isSprinting = false
        this.isCrouching = false
        this.cameraYaw = this.game.view.spherical.theta
        this.cameraPitch = this.game.view.spherical.phi
        this.touchMove = { x: 0, y: 0 }
        this.lookPointer = null
        this.setMobileControls()

        this.game.inputs.addActions([
            { name: 'humanForward', categories: ['wandering'], keys: ['Keyboard.KeyW', 'Keyboard.ArrowUp'] },
            { name: 'humanBackward', categories: ['wandering'], keys: ['Keyboard.KeyS', 'Keyboard.ArrowDown'] },
            { name: 'humanLeft', categories: ['wandering'], keys: ['Keyboard.KeyA', 'Keyboard.ArrowLeft'] },
            { name: 'humanRight', categories: ['wandering'], keys: ['Keyboard.KeyD', 'Keyboard.ArrowRight'] },
        ])

        this.game.ticker.events.on('tick', () => this.update(), 8)
    }

    setMobileControls()
    {
        const hud = document.createElement('div')
        hud.className = 'nexus-hira-hud'
        hud.style.cssText = 'position:absolute;inset:0;z-index:30;pointer-events:none;display:none;touch-action:none;font-family:Arial,sans-serif;'
        this.game.domElement.appendChild(hud)
        this.hud = hud

        const joystick = document.createElement('div')
        joystick.style.cssText = 'position:absolute;left:22px;bottom:28px;width:132px;height:132px;border:2px solid #ffffff88;border-radius:50%;background:#11182755;pointer-events:auto;touch-action:none;'
        const knob = document.createElement('div')
        knob.style.cssText = 'position:absolute;left:39px;top:39px;width:50px;height:50px;border-radius:50%;background:#8b5cf6dd;border:2px solid #fff;'
        joystick.appendChild(knob)
        hud.appendChild(joystick)
        this.joystick = joystick
        this.joystickKnob = knob

        const addButton = (label, right, bottom, callback) =>
        {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = label
            button.style.cssText = `position:absolute;right:${right};bottom:${bottom};width:64px;height:64px;border-radius:50%;border:1px solid #ffffffaa;background:#171326dd;color:white;font-weight:700;font-size:12px;pointer-events:auto;touch-action:none;`
            button.addEventListener('pointerdown', (event) =>
            {
                event.preventDefault()
                button.setPointerCapture(event.pointerId)
                callback(true)
            })
            const release = (event) => { event.preventDefault(); callback(false) }
            button.addEventListener('pointerup', release)
            button.addEventListener('pointercancel', release)
            hud.appendChild(button)
        }

        addButton('JUMP', '26px', '112px', (active) => { if(active) this.jump() })
        addButton('RUN', '98px', '42px', (active) => { this.isSprinting = active })
        addButton('CROUCH', '98px', '114px', (active) => { this.isCrouching = active })

        joystick.addEventListener('pointerdown', (event) =>
        {
            event.preventDefault()
            joystick.setPointerCapture(event.pointerId)
            this.updateJoystick(event)
        })
        joystick.addEventListener('pointermove', (event) =>
        {
            if(joystick.hasPointerCapture(event.pointerId)) this.updateJoystick(event)
        })
        const resetJoystick = () =>
        {
            this.touchMove.x = 0
            this.touchMove.y = 0
            knob.style.transform = 'translate(0px, 0px)'
        }
        joystick.addEventListener('pointerup', resetJoystick)
        joystick.addEventListener('pointercancel', resetJoystick)

        hud.addEventListener('pointerdown', (event) =>
        {
            if(event.target.closest('button') || joystick.contains(event.target)) return
            if(event.clientX < window.innerWidth * 0.42) return
            this.lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
            hud.setPointerCapture(event.pointerId)
        })
        hud.addEventListener('pointermove', (event) =>
        {
            if(!this.lookPointer || this.lookPointer.id !== event.pointerId) return
            const dx = event.clientX - this.lookPointer.x
            const dy = event.clientY - this.lookPointer.y
            this.lookPointer.x = event.clientX
            this.lookPointer.y = event.clientY
            this.cameraYaw -= dx * 0.006
            this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.004, 0.45, 1.35)
            this.game.view.spherical.theta = this.cameraYaw
            this.game.view.spherical.phi = this.cameraPitch
        })
        const endLook = (event) =>
        {
            if(this.lookPointer?.id === event.pointerId) this.lookPointer = null
        }
        hud.addEventListener('pointerup', endLook)
        hud.addEventListener('pointercancel', endLook)

        const updateMode = () =>
        {
            const touchMode = navigator.maxTouchPoints > 0 || ('ontouchstart' in window) || this.game.inputs.mode === 3
            hud.style.display = touchMode ? 'block' : 'none'
        }
        this.game.inputs.events.on('modeChange', updateMode)
        updateMode()
    }

    updateJoystick(event)
    {
        const rect = this.joystick.getBoundingClientRect()
        const dx = event.clientX - (rect.left + rect.width / 2)
        const dy = event.clientY - (rect.top + rect.height / 2)
        const radius = 42
        const length = Math.hypot(dx, dy)
        const scale = length > radius ? radius / length : 1
        const x = dx * scale
        const y = dy * scale
        this.touchMove.x = x / radius
        this.touchMove.y = -y / radius
        this.joystickKnob.style.transform = `translate(${x}px, ${y}px)`
    }

    jump()
    {
        if(!this.isGrounded) return
        this.verticalVelocity = 6.2
        this.isGrounded = false
    }

    update()
    {
        const actions = this.game.inputs.actions
        const keyForward = Number(actions.get('humanForward')?.active || 0) - Number(actions.get('humanBackward')?.active || 0)
        const keySide = Number(actions.get('humanRight')?.active || 0) - Number(actions.get('humanLeft')?.active || 0)
        const forward = keyForward || this.touchMove.y
        const sideways = keySide || this.touchMove.x
        const moving = Math.abs(forward) + Math.abs(sideways) > 0.08
        const delta = Math.min(this.game.ticker.delta, 0.05)

        const yaw = this.game.view.spherical.theta
        this.forwardVector.set(-Math.sin(yaw), 0, -Math.cos(yaw))
        this.rightVector.set(Math.cos(yaw), 0, -Math.sin(yaw))
        this.moveDirection.copy(this.forwardVector).multiplyScalar(forward)
            .addScaledVector(this.rightVector, sideways)
        if(this.moveDirection.lengthSq() > 1) this.moveDirection.normalize()

        if(moving)
        {
            const speed = this.isCrouching ? 1.6 : (this.isSprinting ? 7 : this.speed)
            this.group.position.addScaledVector(this.moveDirection, speed * delta)
            this.group.rotation.y = Math.atan2(this.moveDirection.x, this.moveDirection.z)
            this.walkTime += delta * (this.isSprinting ? 13 : 9)
        }

        if(!this.isGrounded)
        {
            this.verticalVelocity -= 17 * delta
            this.group.position.y += this.verticalVelocity * delta
            if(this.group.position.y <= 0)
            {
                this.group.position.y = 0
                this.verticalVelocity = 0
                this.isGrounded = true
            }
        }

        const stride = moving ? Math.sin(this.walkTime) * (this.isCrouching ? 0.18 : 0.42) : 0
        this.leftLeg.rotation.x = stride
        this.rightLeg.rotation.x = -stride
        this.leftArm.rotation.x = -stride * 0.6
        this.rightArm.rotation.x = stride * 0.6
        this.visual.scale.y = this.isCrouching ? 0.78 : 1
        this.visual.position.y = this.isGrounded && moving ? Math.abs(Math.sin(this.walkTime * 2)) * 0.025 : 0

        const focus = this.game.view.focusPoint
        focus.trackedPosition.set(this.group.position.x, 0.9, this.group.position.z)
        focus.isTracking = true
        focus.magnet.active = false
    }
}
